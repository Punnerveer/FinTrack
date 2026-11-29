import test from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import { createApp } from "../src/app.js";

let server, base, cookieA, cookieB;

test.before(async()=>{
  await mongoose.connect("mongodb://localhost:27017/fintrack_test");
  await mongoose.connection.db.dropDatabase();
  const app=createApp();
  await new Promise(resolve=>{
    server=app.listen(0,"127.0.0.1",resolve);
  });
  base=`http://127.0.0.1:${server.address().port}`;
});

test.after(async()=>{
  await new Promise(resolve=>server.close(resolve));
  await mongoose.connection.db.dropDatabase();
  await mongoose.disconnect();
});

async function request(path,{method="GET",cookie,cors=true,body}={}){
  const headers={"Content-Type":"application/json"};
  if(cors)headers.Origin="http://localhost:5173";
  if(cookie)headers.Cookie=cookie;
  const response=await fetch(base+path,{method,headers,body:body===undefined?undefined:JSON.stringify(body)});
  const text=await response.text();
  let data=null;
  try{data=text?JSON.parse(text):null}catch{}
  return {response,data,setCookie:response.headers.get("set-cookie")};
}

test("register, login, transaction ownership, export, and origin defense",async()=>{
  const a=await request("/api/auth/register",{method:"POST",body:{name:"Test User A",email:"a@example.com",password:"LongPass123!"}});
  assert.equal(a.response.status,201);
  cookieA=a.setCookie.split(";")[0];

  const b=await request("/api/auth/register",{method:"POST",body:{name:"Test User B",email:"b@example.com",password:"LongPass123!"}});
  assert.equal(b.response.status,201);
  cookieB=b.setCookie.split(";")[0];

  const cats=await request("/api/categories",{cookie:cookieA});
  const expense=cats.data.items.find(c=>c.type==="expense");
  const created=await request("/api/transactions",{method:"POST",cookie:cookieA,body:{type:"expense",amount:125.5,categoryId:String(expense._id),date:"2026-11-28",description:"Integration purchase",paymentMethod:"UPI"}});
  assert.equal(created.response.status,201);
  assert.equal(created.data.item.amountMinor,12550);

  const foreign=await request(`/api/transactions/${created.data.item._id}`,{cookie:cookieB});
  assert.equal(foreign.response.status,404);

  const exported=await request("/api/transactions/export",{cookie:cookieA});
  assert.equal(exported.response.status,200);

  const preview=await request("/api/transactions/import/preview",{method:"POST",cookie:cookieA,body:{csv:"date,description,amount,type,category,paymentMethod,notes\n2026-11-27,CSV Lunch,250,expense,"+expense.name+",UPI,Test import"}});
  assert.equal(preview.response.status,200);
  assert.equal(preview.data.valid,1);
  const commit=await request("/api/transactions/import/commit",{method:"POST",cookie:cookieA,body:{rows:preview.data.items}});
  assert.equal(commit.response.status,200);
  assert.equal(commit.data.imported,1);
  const repeat=await request("/api/transactions/import/commit",{method:"POST",cookie:cookieA,body:{rows:preview.data.items}});
  assert.equal(repeat.data.imported,0);

  const rule=await request("/api/recurring",{method:"POST",cookie:cookieA,body:{type:"expense",amount:799,categoryId:String(expense._id),description:"Idempotent test rule",frequency:"monthly",startDate:"2026-11-28",nextRunDate:"2026-11-28",paymentMethod:"UPI"}});
  assert.equal(rule.response.status,201);
  const firstRun=await request(`/api/recurring/${rule.data.item._id}/run-now`,{method:"POST",cookie:cookieA,body:{}});
  const secondRun=await request(`/api/recurring/${rule.data.item._id}/run-now`,{method:"POST",cookie:cookieA,body:{}});
  assert.equal(firstRun.response.status,200);
  assert.equal(secondRun.response.status,200);
  assert.notEqual(firstRun.data.nextRunDate,secondRun.data.nextRunDate);

  const denied=await request("/api/transactions",{method:"POST",cookie:cookieA,cors:false,body:{type:"expense",amount:10,categoryId:String(expense._id),date:"2026-11-28",description:"Denied"}});
  assert.equal(denied.response.status,403);

  const logout=await request("/api/auth/logout",{method:"POST",cookie:cookieA,body:{}});
  assert.equal(logout.response.status,200);
});
