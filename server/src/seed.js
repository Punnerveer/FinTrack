import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import { config } from "./config.js";
import { User, Category, Transaction, Budget, Goal, Recurring } from "./models.js";

await mongoose.connect(config.mongoUri);
await Transaction.updateMany(
  { importFingerprint: null },
  { $unset: { importFingerprint: 1 } }
);
const reset=process.argv.includes("--reset-demo");
let user=await User.findOne({email:"demo@fintrack.app"});
if(reset&&user){
  await Promise.all([Transaction.deleteMany({userId:user._id}),Budget.deleteMany({userId:user._id}),Goal.deleteMany({userId:user._id}),Recurring.deleteMany({userId:user._id}),Category.deleteMany({userId:user._id})]);
}
if(!user){
  user=await User.create({name:"Aarav Mehta",email:"demo@fintrack.app",passwordHash:await bcrypt.hash("Demo1234!",12),currency:"INR",locale:"en-IN",timezone:"Asia/Kolkata",hasFinancialRecords:true});
}
await Category.deleteMany({_id:null});

const defaults=[
 ["Salary","income","#2F7658","briefcase"],["Freelance","income","#536A68","laptop"],["Investments","income","#A97820","chart"],
 ["Housing","expense","#B44D35","home"],["Groceries","expense","#2F7658","basket"],["Dining","expense","#A97820","utensils"],["Transport","expense","#536A68","car"],["Utilities","expense","#7A6B72","bolt"],["Health","expense","#8C6F67","heart"],["Shopping","expense","#B44D35","bag"],["Entertainment","expense","#536A68","ticket"],["Education","expense","#2F7658","book"]
];
const cats=new Map();
for(let i=0;i<defaults.length;i++){
  const [name,type,color,icon]=defaults[i];
  const c=await Category.findOneAndUpdate({userId:user._id,name,type},{userId:user._id,name,type,color,icon,sortOrder:i},{upsert:true,new:true,setDefaultsOnInsert:true});
  cats.set(name,c._id);
}

await Transaction.deleteMany(reset?{userId:user._id}:{userId:user._id,notes:"Deterministic seed data"});
const today=new Date();
const tx=[];
function dateAgo(months,day){const d=new Date(Date.UTC(today.getUTCFullYear(),today.getUTCMonth()-months,day));return d.toISOString().slice(0,10);}
for(let m=6;m>=0;m--){
  const salary=8500000+(6-m)*50000;
  tx.push({userId:user._id,type:"income",amountMinor:salary,categoryId:cats.get("Salary"),date:dateAgo(m,1),description:"Monthly salary",paymentMethod:"Bank transfer",notes:"Deterministic seed data",tags:["salary"]});
  if(m>=3)tx.push({userId:user._id,type:"income",amountMinor:750000,categoryId:cats.get("Freelance"),date:dateAgo(m,18),description:"Freelance project",paymentMethod:"Bank transfer",notes:"Deterministic seed data",tags:["work"]});
  const expenses=[
    ["Housing",1800000,"Rent", "UPI"],["Groceries",145000+((m*321)%50000),"BigBasket groceries","Card"],["Dining",62000+((m*197)%32000),"Swiggy dinner","UPI"],
    ["Transport",28000+((m*73)%18000),"Metro and Uber","UPI"],["Utilities",92000+((m*53)%28000),"Jio, Airtel and electricity","Auto debit"],["Shopping",m===2?390000:76000,"DMart household shopping","Card"],
    ["Entertainment",38000,"Movie and streaming","UPI"],["Health",m===4?210000:45000,"Medical and pharmacy","Cash"]
  ];
  for(let i=0;i<expenses.length;i++){const [category,amount,description,paymentMethod]=expenses[i];tx.push({userId:user._id,type:"expense",amountMinor:amount,categoryId:cats.get(category),date:dateAgo(m,5+i*3),description,paymentMethod,notes:"Deterministic seed data",tags:[category.toLowerCase()]});}
}
await Transaction.insertMany(tx);
await Budget.deleteMany(reset?{userId:user._id}:{userId:user._id,monthKey:today.toISOString().slice(0,7)});
const mk=today.toISOString().slice(0,7);
await Budget.insertMany([
 {userId:user._id,categoryId:cats.get("Groceries"),monthKey:mk,amountMinor:300000,alertThreshold:80},
 {userId:user._id,categoryId:cats.get("Dining"),monthKey:mk,amountMinor:120000,alertThreshold:75},
 {userId:user._id,categoryId:cats.get("Transport"),monthKey:mk,amountMinor:100000,alertThreshold:80},
 {userId:user._id,categoryId:cats.get("Utilities"),monthKey:mk,amountMinor:150000,alertThreshold:80},
 {userId:user._id,categoryId:cats.get("Shopping"),monthKey:mk,amountMinor:100000,alertThreshold:80}
]);
await Goal.deleteMany(reset?{userId:user._id}:{userId:user._id});
await Goal.insertMany([
 {userId:user._id,name:"Emergency Fund",targetMinor:5000000,targetDate:"2027-03-31",color:"#2F7658",contributions:[{amountMinor:2500000,date:dateAgo(5,10),note:"Opening contribution"},{amountMinor:500000,date:dateAgo(2,12),note:"Monthly contribution"}]},
 {userId:user._id,name:"New Laptop",targetMinor:1200000,targetDate:"2027-01-15",color:"#536A68",contributions:[{amountMinor:700000,date:dateAgo(3,15),note:"Saved"}]},
 {userId:user._id,name:"Travel Fund",targetMinor:3000000,targetDate:"2027-09-30",color:"#A97820",contributions:[{amountMinor:450000,date:dateAgo(1,20),note:"Trip fund"}]}
]);
await Recurring.deleteMany(reset?{userId:user._id}:{userId:user._id,source:"user"});
await Recurring.insertMany([
 {userId:user._id,type:"income",amountMinor:8500000,categoryId:cats.get("Salary"),description:"Monthly salary",paymentMethod:"Bank transfer",frequency:"monthly",startDate:dateAgo(6,1),nextRunDate:`${mk}-01`,active:true,source:"user"},
 {userId:user._id,type:"expense",amountMinor:1800000,categoryId:cats.get("Housing"),description:"Apartment rent",paymentMethod:"Bank transfer",frequency:"monthly",startDate:dateAgo(6,5),nextRunDate:`${mk}-05`,active:true,source:"user"},
 {userId:user._id,type:"expense",amountMinor:29900,categoryId:cats.get("Entertainment"),description:"Netflix and streaming",paymentMethod:"Card",frequency:"monthly",startDate:dateAgo(6,10),nextRunDate:`${mk}-10`,active:true,source:"user"},
 {userId:user._id,type:"expense",amountMinor:79900,categoryId:cats.get("Utilities"),description:"Jio fiber",paymentMethod:"Auto debit",frequency:"monthly",startDate:dateAgo(6,12),nextRunDate:`${mk}-12`,active:true,source:"user"}
]);
user.hasFinancialRecords=true;await user.save();
console.log("Seed complete.");
console.log("Demo login: demo@fintrack.app / Demo1234!");
await mongoose.disconnect();
