import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import Papa from "papaparse";
import crypto from "node:crypto";
import { User, Category, Transaction, Budget, Goal, Recurring } from "./models.js";
import { auth, requireOrigin } from "./middleware.js";
import { minor, dateOnly, monthKey, signToken, cookieOptions, fingerprint, error } from "./utils.js";

export function createApp() {
  const app = express();
  app.use(helmet({ crossOriginResourcePolicy: false }));

  const allowedOrigins = [
  process.env.CLIENT_URL,
  "http://localhost:5173",
  "http://localhost:5174"
  ].filter(Boolean);

  app.use(cors({
  origin: allowedOrigins,
  credentials: true
  }));
  app.use(express.json({ limit: "1mb" }));
  app.use(cookieParser());
  app.use(requireOrigin);

  app.get("/api/health", (_req, res) => res.json({
    status: "ok",
    database: mongoose.connection.readyState === 1 ? "connected" : "disconnected"
  }));

  app.post("/api/auth/register", async (req, res) => {
    try {
      const { name, email, password } = req.body;
      if (!name?.trim() || !/^\S+@\S+\.\S+$/.test(email || "") || !password || password.length < 10)
        return error(res, 422, "Please provide valid registration details");
      if (await User.findOne({ email: email.toLowerCase().trim() })) return error(res, 409, "An account with that email already exists");
      const passwordHash = await bcrypt.hash(password, 12);
      const user = await User.create({ name: name.trim(), email: email.toLowerCase(), passwordHash });
      const defaults = [
        ["Salary","income","#2F7658","briefcase"],["Freelance","income","#536A68","laptop"],["Investments","income","#A97820","chart"],
        ["Housing","expense","#B44D35","home"],["Groceries","expense","#2F7658","basket"],["Dining","expense","#A97820","utensils"],
        ["Transport","expense","#536A68","car"],["Utilities","expense","#7A6B72","bolt"],["Health","expense","#8C6F67","heart"],
        ["Shopping","expense","#B44D35","bag"],["Entertainment","expense","#536A68","ticket"],["Education","expense","#2F7658","book"]
      ];
      await Category.insertMany(defaults.map(([name,type,color,icon], i) => ({ userId:user._id,name,type,color,icon,sortOrder:i })));
      const token = signToken(user._id);
      res.cookie("fintrack_session", token, cookieOptions());
      res.status(201).json({ success:true, user:safeUser(user) });
    } catch (e) { console.error(e); error(res,500,"Unable to create account"); }
  });

  app.post("/api/auth/login", async (req,res) => {
    const { email, password } = req.body;
    const user = await User.findOne({ email:(email||"").toLowerCase().trim() }).select("+passwordHash");
    if (!user || !await bcrypt.compare(password || "", user.passwordHash))
      return error(res,401,"Email or password is incorrect");
    res.cookie("fintrack_session", signToken(user._id), cookieOptions());
    res.json({ success:true, user:safeUser(user) });
  });

  app.post("/api/auth/logout", (_req,res) => {
    res.clearCookie("fintrack_session", { ...cookieOptions(), maxAge: undefined });
    res.json({ success:true });
  });

  app.get("/api/auth/me", auth, (req,res) => res.json({ success:true, user:safeUser(req.user) }));
  app.patch("/api/auth/profile", auth, async (req,res) => {
    const { name, currency, locale, timezone } = req.body;
    if (name?.trim()) req.user.name=name.trim();
    if (req.user.hasFinancialRecords && currency && currency!==req.user.currency)
      return error(res,409,"Base currency is locked after the first financial record");
    if (currency) req.user.currency=currency;
    if (locale) req.user.locale=locale;
    if (timezone) req.user.timezone=timezone;
    await req.user.save();
    res.json({ success:true,user:safeUser(req.user) });
  });

  app.patch("/api/auth/password", auth, async (req,res) => {
    const user=await User.findById(req.user._id).select("+passwordHash");
    if (!await bcrypt.compare(req.body.currentPassword||"",user.passwordHash)) return error(res,401,"Current password is incorrect");
    if (!req.body.newPassword || req.body.newPassword.length<10) return error(res,422,"New password must be at least 10 characters");
    user.passwordHash=await bcrypt.hash(req.body.newPassword,12); await user.save();
    res.cookie("fintrack_session",signToken(user._id),cookieOptions());
    res.json({ success:true });
  });

  app.delete("/api/auth/account", auth, async (req,res) => {
    if (req.body.confirmation!=="DELETE") return error(res,422,"Type DELETE to confirm");
    const user=await User.findById(req.user._id).select("+passwordHash");
    if (!await bcrypt.compare(req.body.password||"",user.passwordHash)) return error(res,401,"Password is incorrect");
    await Promise.all([Transaction.deleteMany({userId:user._id}),Category.deleteMany({userId:user._id}),Budget.deleteMany({userId:user._id}),Goal.deleteMany({userId:user._id}),Recurring.deleteMany({userId:user._id}),user.deleteOne()]);
    res.clearCookie("fintrack_session",{ ...cookieOptions(), maxAge:undefined });
    res.json({ success:true });
  });

  app.get("/api/categories", auth, async (req,res) => {
    const includeArchived=req.query.includeArchived==="true";
    const q={userId:req.user._id,...(!includeArchived?{archived:false}:{})};
    const categories=await Category.find(q).sort({type:1,sortOrder:1,name:1});
    res.json({success:true,items:categories});
  });
  app.post("/api/categories", auth, async (req,res) => {
    if (!["income","expense"].includes(req.body.type)||!req.body.name?.trim()) return error(res,422,"Valid name and type are required");
    const category=await Category.create({...req.body,userId:req.user._id,name:req.body.name.trim()});
    res.status(201).json({success:true,item:category});
  });
  app.patch("/api/categories/:id", auth, async (req,res) => {
    const category=await Category.findOne({_id:req.params.id,userId:req.user._id}); if(!category)return error(res,404,"Category not found");
    if(req.body.name)category.name=req.body.name.trim();
    if(req.body.color)category.color=req.body.color;
    if(req.body.icon)category.icon=req.body.icon;
    if(typeof req.body.archived==="boolean")category.archived=req.body.archived;
    await category.save(); res.json({success:true,item:category});
  });
  app.delete("/api/categories/:id",auth,async(req,res)=>{
    const category=await Category.findOne({_id:req.params.id,userId:req.user._id}); if(!category)return error(res,404,"Category not found");
    const count=await Transaction.countDocuments({categoryId:category._id,userId:req.user._id});
    if(count) return error(res,409,"Category is used by transactions; archive or reassign it");
    await category.deleteOne();res.status(204).end();
  });

  app.get("/api/transactions/export",auth,transactionHandler("export"));
  app.post("/api/transactions/bulk-delete",auth,async(req,res)=>{
    if(!Array.isArray(req.body.ids)||req.body.ids.length>500)return error(res,422,"Provide a valid list of up to 500 records");
    const result=await Transaction.deleteMany({_id:{$in:req.body.ids},userId:req.user._id});
    res.json({success:true,deleted:result.deletedCount});
  });
  app.post("/api/transactions/import/preview",auth,async(req,res)=>{
    const text=String(req.body.csv||"").slice(0,2*1024*1024);
    if(!text) return error(res,422,"CSV content is required");
    const parsed=Papa.parse(text,{header:true,skipEmptyLines:true});
    if(parsed.errors.length) return res.status(422).json({success:false,message:"CSV could not be parsed",errors:parsed.errors.slice(0,20)});
    const categories=await Category.find({userId:req.user._id,archived:false});
    const rows=parsed.data.slice(0,1000).map((row,i)=>{
      const errs=[];
      const date=dateOnly(row.date||row.Date);
      const type=(row.type||row.Type||"").toLowerCase().trim();
      const amount=minor.toMinor(row.amount||row.Amount);
      const description=(row.description||row.Description||"").trim();
      const categoryName=row.category||row.Category||"";
      const category=categories.find(c=>c.name.toLowerCase().trim()===categoryName.toLowerCase().trim()&&c.type===type);
      if(!date)errs.push("Invalid date");
      if(!["income","expense"].includes(type))errs.push("Invalid type");
      if(!amount)errs.push("Invalid amount");
      if(!description)errs.push("Description required");
      if(!category)errs.push("Category not found or type mismatch");
      return {row:i+2,date,type,amountMinor:amount,description,categoryId:category?._id,paymentMethod:row.paymentMethod||row["Payment Method"]||"Cash",notes:row.notes||"",valid:errs.length===0,errors:errs};
    });
    const validRows=rows.filter(r=>r.valid);const fingerprints=validRows.map(r=>fingerprint({...r,categoryId:String(r.categoryId)}));const existing=await Transaction.find({userId:req.user._id,importFingerprint:{$in:fingerprints}}).select("importFingerprint");const existingSet=new Set(existing.map(t=>t.importFingerprint)),seen=new Set();
    for(const row of rows){if(!row.valid)continue;const value=fingerprint({...row,categoryId:String(row.categoryId)});row.duplicate=existingSet.has(value)||seen.has(value);seen.add(value);}
    res.json({success:true,items:rows,total:rows.length,valid:rows.filter(r=>r.valid).length});
  });
  app.post("/api/transactions/import/commit",auth,async(req,res)=>{
    if(!Array.isArray(req.body.rows)||req.body.rows.length>1000)return error(res,422,"Rows must be a list of up to 1000");
    let imported=0,failed=0,skipped=0,incomeMinor=0,expenseMinor=0;
    for(const r of req.body.rows){
      if(r.selected===false||r.valid===false){skipped++;continue;}
      const category=await Category.findOne({_id:r.categoryId,userId:req.user._id,type:r.type,archived:false});
      if(!category||!dateOnly(r.date)||!Number.isSafeInteger(r.amountMinor)||r.amountMinor<=0){failed++;continue;}
      const fp=fingerprint({...r,categoryId:String(category._id)});
      if(await Transaction.exists({userId:req.user._id,importFingerprint:fp})){skipped++;continue;}
      await Transaction.create({userId:req.user._id,type:r.type,amountMinor:r.amountMinor,categoryId:category._id,date:r.date,description:r.description,paymentMethod:r.paymentMethod||"Cash",notes:r.notes||"",tags:[],importFingerprint:fp});
      imported++;
      if(r.type==="income")incomeMinor+=r.amountMinor;else expenseMinor+=r.amountMinor;
    }
    if(imported)await User.updateOne({_id:req.user._id},{$set:{hasFinancialRecords:true}});
    res.json({success:true,imported,skipped,failed,incomeMinor,expenseMinor});
  });

  app.get("/api/transactions",auth,transactionHandler("list"));
  app.post("/api/transactions",auth,async(req,res)=>{
    const amount=minor.toMinor(req.body.amount); // Also accept amountMinor
    const amountMinor=Number.isSafeInteger(req.body.amountMinor)?req.body.amountMinor:amount;
    const date=dateOnly(req.body.date); if(!amountMinor||amountMinor<=0||!date||!req.body.description?.trim())return error(res,422,"Amount, date, and description are required");
    const category=await Category.findOne({_id:req.body.categoryId,userId:req.user._id,type:req.body.type,archived:false});
    if(!category)return error(res,422,"Category must belong to you and match the transaction type");
    const transaction=await Transaction.create({userId:req.user._id,type:req.body.type,amountMinor,categoryId:category._id,date,description:req.body.description.trim(),paymentMethod:req.body.paymentMethod||"Cash",notes:req.body.notes||"",tags:Array.isArray(req.body.tags)?req.body.tags.slice(0,8):[]});
    await User.updateOne({_id:req.user._id},{$set:{hasFinancialRecords:true}});
    res.status(201).json({success:true,item:transaction});
  });
  app.get("/api/transactions/:id",auth,async(req,res)=>{
    const item=await Transaction.findOne({_id:req.params.id,userId:req.user._id}).populate("categoryId","name type color");
    if(!item)return error(res,404,"Transaction not found");res.json({success:true,item});
  });
  app.patch("/api/transactions/:id",auth,async(req,res)=>{
    const item=await Transaction.findOne({_id:req.params.id,userId:req.user._id});if(!item)return error(res,404,"Transaction not found");
    if(req.body.description)item.description=req.body.description.trim();
    if(req.body.notes!==undefined)item.notes=req.body.notes;
    if(req.body.paymentMethod)item.paymentMethod=req.body.paymentMethod;
    if(req.body.tags)item.tags=req.body.tags.slice(0,8);
    if(req.body.date&&dateOnly(req.body.date))item.date=req.body.date;
    if(req.body.amountMinor&&Number.isSafeInteger(req.body.amountMinor)&&req.body.amountMinor>0)item.amountMinor=req.body.amountMinor;
    else if(req.body.amount)item.amountMinor=minor.toMinor(req.body.amount);
    if(req.body.type)item.type=req.body.type;
    if(req.body.categoryId){const c=await Category.findOne({_id:req.body.categoryId,userId:req.user._id,type:item.type,archived:false});if(!c)return error(res,422,"Invalid category");item.categoryId=c._id;}
    await item.save();res.json({success:true,item});
  });
  app.delete("/api/transactions/:id",auth,async(req,res)=>{
    const r=await Transaction.deleteOne({_id:req.params.id,userId:req.user._id});if(!r.deletedCount)return error(res,404,"Transaction not found");res.status(204).end();
  });

  app.get("/api/budgets/summary",auth,budgetSummary);
  app.get("/api/budgets",auth,async(req,res)=>{
    const mk=monthKey(req.query.monthKey)||new Date().toISOString().slice(0,7);
    const budgets=await Budget.find({userId:req.user._id,monthKey:mk}).populate("categoryId","name color");
    const items=[];for(const b of budgets){const spent=await Transaction.aggregate([{$match:{userId:req.user._id,categoryId:b.categoryId._id,date:{ $gte:`${mk}-01`,$lt:nextMonth(mk)}}},{$group:{_id:null,total:{$sum:"$amountMinor"}}}]);const spentMinor=spent[0]?.total||0;const percentUsed=b.amountMinor?spentMinor/b.amountMinor*100:0;items.push({...b.toObject(),spentMinor,remainingMinor:b.amountMinor-spentMinor,percentUsed,status:spentMinor>b.amountMinor?"exceeded":percentUsed>=b.alertThreshold?"warning":"normal"});}
    items.sort((a,b)=>({exceeded:0,warning:1,normal:2}[a.status]-{exceeded:0,warning:1,normal:2}[b.status]));
    res.json({success:true,items});
  });
  app.post("/api/budgets",auth,async(req,res)=>{
    const amount=Number.isSafeInteger(req.body.amountMinor)?req.body.amountMinor:minor.toMinor(req.body.amount);
    if(!amount||!monthKey(req.body.monthKey))return error(res,422,"Valid amount and month are required");
    const category=await Category.findOne({_id:req.body.categoryId,userId:req.user._id,type:"expense",archived:false});if(!category)return error(res,422,"Invalid expense category");
    try{const item=await Budget.create({userId:req.user._id,categoryId:category._id,monthKey:req.body.monthKey,amountMinor:amount,alertThreshold:req.body.alertThreshold||80});res.status(201).json({success:true,item});}catch(e){if(e.code===11000)return error(res,409,"A budget already exists for this category and month");throw e;}
  });
  app.post("/api/budgets/copy-previous",auth,async(req,res)=>{const target=monthKey(req.body.monthKey);if(!target||!validMonth(target))return error(res,422,"A valid destination month is required");const prev=previousMonth(`${target}-01`).slice(0,7);const [source,existing]=await Promise.all([Budget.find({userId:req.user._id,monthKey:prev}),Budget.find({userId:req.user._id,monthKey:target}).select("categoryId")]);const seen=new Set(existing.map(b=>String(b.categoryId)));const copies=source.filter(b=>!seen.has(String(b.categoryId))).map(b=>({userId:req.user._id,categoryId:b.categoryId,monthKey:target,amountMinor:b.amountMinor,alertThreshold:b.alertThreshold}));if(copies.length)await Budget.insertMany(copies);res.json({success:true,copied:copies.length,skipped:source.length-copies.length});});
  app.patch("/api/budgets/:id",auth,async(req,res)=>{const b=await Budget.findOne({_id:req.params.id,userId:req.user._id});if(!b)return error(res,404,"Budget not found");if(req.body.amountMinor!==undefined||req.body.amount!==undefined){const amount=Number.isSafeInteger(req.body.amountMinor)?req.body.amountMinor:minor.toMinor(req.body.amount);if(!amount||amount<=0)return error(res,422,"Budget amount must be positive");b.amountMinor=amount;}if(req.body.alertThreshold!==undefined){const threshold=Number(req.body.alertThreshold);if(!Number.isFinite(threshold)||threshold<50||threshold>100)return error(res,422,"Alert threshold must be between 50 and 100");b.alertThreshold=threshold;}if(req.body.categoryId){const category=await Category.findOne({_id:req.body.categoryId,userId:req.user._id,type:"expense",archived:false});if(!category)return error(res,422,"Invalid expense category");b.categoryId=category._id;}try{await b.save();res.json({success:true,item:b});}catch(e){if(e.code===11000)return error(res,409,"A budget already exists for this category and month");throw e;}});
  app.delete("/api/budgets/:id",auth,async(req,res)=>{const r=await Budget.deleteOne({_id:req.params.id,userId:req.user._id});if(!r.deletedCount)return error(res,404,"Budget not found");res.status(204).end();});

  app.get("/api/goals",auth,async(req,res)=>{const items=await Goal.find({userId:req.user._id}).sort({archived:1,targetDate:1});const enriched=items.map(g=>{const saved=g.contributions.reduce((n,c)=>n+c.amountMinor,0);return{...g.toObject(),savedMinor:saved,progress:saved/g.targetMinor*100};});res.json({success:true,items:enriched});});
  app.post("/api/goals",auth,async(req,res)=>{const targetMinor=Number.isSafeInteger(req.body.targetMinor)?req.body.targetMinor:minor.toMinor(req.body.target);if(!targetMinor||!req.body.name?.trim())return error(res,422,"Name and target are required");const g=await Goal.create({userId:req.user._id,name:req.body.name.trim(),targetMinor,targetDate:dateOnly(req.body.targetDate)||null,color:req.body.color||"#2F7658"});res.status(201).json({success:true,item:g});});
  app.patch("/api/goals/:id",auth,async(req,res)=>{const g=await Goal.findOne({_id:req.params.id,userId:req.user._id});if(!g)return error(res,404,"Goal not found");for(const k of ["name","targetDate","color","archived"])if(req.body[k]!==undefined)g[k]=req.body[k];if(req.body.targetMinor)g.targetMinor=req.body.targetMinor;await g.save();res.json({success:true,item:g});});
  app.post("/api/goals/:id/contributions",auth,async(req,res)=>{const g=await Goal.findOne({_id:req.params.id,userId:req.user._id});if(!g)return error(res,404,"Goal not found");const amountMinor=Number.isSafeInteger(req.body.amountMinor)?req.body.amountMinor:minor.toMinor(req.body.amount);if(!amountMinor||amountMinor<=0||!dateOnly(req.body.date))return error(res,422,"Valid amount and date are required");g.contributions.push({amountMinor,date:req.body.date,note:req.body.note||""});await g.save();res.status(201).json({success:true,item:g});});
  app.patch("/api/goals/:id/contributions/:contributionId",auth,async(req,res)=>{const g=await Goal.findOne({_id:req.params.id,userId:req.user._id});if(!g)return error(res,404,"Goal not found");const c=g.contributions.id(req.params.contributionId);if(!c)return error(res,404,"Contribution not found");if(req.body.amountMinor!==undefined||req.body.amount!==undefined){const amount=Number.isSafeInteger(req.body.amountMinor)?req.body.amountMinor:minor.toMinor(req.body.amount);if(!amount||amount<=0)return error(res,422,"Contribution amount must be positive");c.amountMinor=amount;}if(req.body.date!==undefined){if(!dateOnly(req.body.date))return error(res,422,"A valid contribution date is required");c.date=req.body.date;}if(req.body.note!==undefined)c.note=String(req.body.note).slice(0,500);await g.save();res.json({success:true,item:g});});
  app.delete("/api/goals/:id/contributions/:contributionId",auth,async(req,res)=>{const g=await Goal.findOne({_id:req.params.id,userId:req.user._id});if(!g)return error(res,404,"Goal not found");const c=g.contributions.id(req.params.contributionId);if(!c)return error(res,404,"Contribution not found");c.deleteOne();await g.save();res.json({success:true,item:g});});
  app.delete("/api/goals/:id",auth,async(req,res)=>{const r=await Goal.deleteOne({_id:req.params.id,userId:req.user._id});if(!r.deletedCount)return error(res,404,"Goal not found");res.status(204).end();});

  app.get("/api/recurring",auth,async(req,res)=>res.json({success:true,items:await Recurring.find({userId:req.user._id}).sort({nextRunDate:1})}));
  app.post("/api/recurring",auth,async(req,res)=>{const amountMinor=Number.isSafeInteger(req.body.amountMinor)?req.body.amountMinor:minor.toMinor(req.body.amount);const c=await Category.findOne({_id:req.body.categoryId,userId:req.user._id,type:req.body.type,archived:false});if(!amountMinor||!c||!dateOnly(req.body.startDate))return error(res,422,"Valid amount, category, and start date are required");const item=await Recurring.create({userId:req.user._id,type:req.body.type,amountMinor,categoryId:c._id,description:req.body.description||c.name,paymentMethod:req.body.paymentMethod||"Auto debit",frequency:req.body.frequency||"monthly",startDate:req.body.startDate,nextRunDate:req.body.nextRunDate&&dateOnly(req.body.nextRunDate)||req.body.startDate,endDate:dateOnly(req.body.endDate)||null,source:req.body.source||"user"});res.status(201).json({success:true,item});});
  app.patch("/api/recurring/:id",auth,async(req,res)=>{const r=await Recurring.findOne({_id:req.params.id,userId:req.user._id});if(!r)return error(res,404,"Recurring rule not found");for(const k of ["description","paymentMethod","active"])if(req.body[k]!==undefined)r[k]=req.body[k];if(req.body.frequency!==undefined){if(!["weekly","monthly","yearly"].includes(req.body.frequency))return error(res,422,"Invalid frequency");r.frequency=req.body.frequency;}if(req.body.amountMinor!==undefined||req.body.amount!==undefined){const amount=Number.isSafeInteger(req.body.amountMinor)?req.body.amountMinor:minor.toMinor(req.body.amount);if(!amount||amount<=0)return error(res,422,"Amount must be positive");r.amountMinor=amount;}if(req.body.nextRunDate!==undefined){if(!dateOnly(req.body.nextRunDate))return error(res,422,"Invalid next run date");r.nextRunDate=req.body.nextRunDate;}if(req.body.endDate!==undefined){if(req.body.endDate!==null&&!dateOnly(req.body.endDate))return error(res,422,"Invalid end date");r.endDate=req.body.endDate;}if(req.body.categoryId!==undefined){const category=await Category.findOne({_id:req.body.categoryId,userId:req.user._id,type:r.type,archived:false});if(!category)return error(res,422,"Invalid category");r.categoryId=category._id;}await r.save();res.json({success:true,item:r});});
  app.post("/api/recurring/:id/pause",auth,async(req,res)=>{const r=await Recurring.findOne({_id:req.params.id,userId:req.user._id});if(!r)return error(res,404,"Recurring rule not found");r.active=false;await r.save();res.json({success:true,item:r});});
  app.post("/api/recurring/:id/resume",auth,async(req,res)=>{const r=await Recurring.findOne({_id:req.params.id,userId:req.user._id});if(!r)return error(res,404,"Recurring rule not found");r.active=true;await r.save();res.json({success:true,item:r});});
  app.post("/api/recurring/:id/run-now",auth,runRecurring);
  app.post("/api/recurring/:id/skip",auth,async(req,res)=>{const r=await Recurring.findOne({_id:req.params.id,userId:req.user._id});if(!r)return error(res,404,"Recurring rule not found");if(!r.active)return error(res,409,"Resume this rule before skipping an occurrence");const nextRunDate=advanceDate(r.nextRunDate,r.frequency);r.nextRunDate=nextRunDate;if(r.endDate&&nextRunDate>r.endDate)r.active=false;await r.save();res.json({success:true,item:r});});
  app.delete("/api/recurring/:id",auth,async(req,res)=>{const r=await Recurring.deleteOne({_id:req.params.id,userId:req.user._id});if(!r.deletedCount)return error(res,404,"Recurring rule not found");res.status(204).end();});

  app.get("/api/analytics/overview",auth,analyticsOverview);
  app.get("/api/analytics/cashflow",auth,analyticsCashflow);
  app.get("/api/analytics/by-category",auth,analyticsCategory);
  app.get("/api/analytics/trend",auth,analyticsTrend);
  app.get("/api/analytics/top-spending",auth,analyticsTop);
  app.get("/api/analytics/calendar",auth,analyticsCalendar);

  app.get("/api/insights/summary",auth,insightsSummary);
  app.get("/api/insights/insights",auth,insightsList);
  app.post("/api/insights/insights/:id/dismiss",auth,async(req,res)=>{await User.updateOne({_id:req.user._id},{$addToSet:{dismissedInsights:req.params.id}});res.json({success:true});});

  app.use((err,_req,res,_next)=>{if((err.status||500)>=500)console.error(err);res.status(err.status||500).json({success:false,message:err.status===422?err.message:"Internal server error"});});
  return app;
}

function safeUser(u){return{id:u._id,name:u.name,email:u.email,currency:u.currency,locale:u.locale,timezone:u.timezone,hasFinancialRecords:u.hasFinancialRecords};}
function nextMonth(mk){const [y,m]=mk.split("-").map(Number);return m===12?`${y+1}-01-01`:`${y}-${String(m+1).padStart(2,"0")}-01`;}
function rangeMatch(req,userId){const q={userId};if(req.query.from&&req.query.to)q.date={$gte:req.query.from,$lt:req.query.to==="all"?undefined:req.query.to};delete q.date.$lt;if(req.query.to!=="all"&&!req.query.to)delete q.date;return q;}

function transactionHandler(mode){
  return async function(req,res){
    const uid=req.user._id;
    if(req.query.sortBy&&!['newest','oldest','highest','lowest'].includes(req.query.sortBy))throw Object.assign(new Error("Invalid sort option"),{status:422});
    if(mode==="export"){
      const q=buildTransactionQuery(req,uid);const items=await Transaction.find(q).populate("categoryId","name").sort({date:-1});
      const rows=[["Date","Description","Type","Amount","Category","Payment Method","Notes","Tags"]];
      for(const t of items){const vals=[t.date,sanitizeCsv(t.description),t.type,(t.amountMinor/100).toFixed(2),sanitizeCsv(t.categoryId?.name||""),sanitizeCsv(t.paymentMethod),sanitizeCsv(t.notes),t.tags.join(";")];rows.push(vals.map(csvEscape));}
      res.setHeader("Content-Type","text/csv; charset=utf-8");res.setHeader("Content-Disposition",'attachment; filename="fintrack-transfers.csv"');res.send("\ufeff"+rows.map(r=>r.join(",")).join("\r\n"));return;
    }
    const q=buildTransactionQuery(req,uid);const page=Math.min(Math.max(Number(req.query.page)||1,1),10000);const limit=Math.min(Math.max(Number(req.query.limit)||25,1),100);
    const sortBy={newest:"date",oldest:"date",highest:"amountMinor",lowest:"amountMinor"}[req.query.sortBy]||"date";const sortDir=req.query.sortDir==="asc"?1:-1;const sort={ [sortBy]:req.query.sortBy==="highest"||req.query.sortBy==="lowest"?"asc"===req.query.sortDir?1:-1:sortDir };
    if(req.query.sortBy==="oldest")sort[sortBy]=1;if(req.query.sortBy==="highest")sort[sortBy]=-1;if(req.query.sortBy==="lowest")sort[sortBy]=1;
    if(req.query.search){
      const term=String(req.query.search).slice(0,100).replace(/[.*+?^${}()|[\]\\]/g,"\\$&");
      const matchingCategories=await Category.find({userId:uid,name:{$regex:term,$options:"i"}}).select("_id");
      q.$or=[...(q.$or||[]),{categoryId:{$in:matchingCategories.map(c=>c._id)}}];
    }
    const [items,total,totalAgg]=await Promise.all([
      Transaction.find(q).populate("categoryId","name type color").sort(sort).skip((page-1)*limit).limit(limit),
      Transaction.countDocuments(q),
      Transaction.aggregate([
        {$match:q},
        {$group:{_id:"$type",total:{$sum:"$amountMinor"},count:{$sum:1},highest:{$max:"$amountMinor"},average:{$avg:"$amountMinor"}}}
      ])
    ]);
    const summary={incomeMinor:0,expenseMinor:0,incomeCount:0,expenseCount:0,highestExpenseMinor:null,averageExpenseMinor:null};for(const r of totalAgg){const income=r._id==="income";summary[income?"incomeMinor":"expenseMinor"]=r.total;summary[income?"incomeCount":"expenseCount"]=r.count;if(!income){summary.highestExpenseMinor=r.highest;summary.averageExpenseMinor=Math.round(r.average);}}
    res.json({success:true,items,total,page,limit,pages:Math.max(1,Math.ceil(total/limit)),summary});
  };
}
function buildTransactionQuery(req,uid){
  const q={userId:uid};if(req.query.type&&["income","expense"].includes(req.query.type))q.type=req.query.type;
  if(req.query.type&&!['income','expense'].includes(req.query.type))throw Object.assign(new Error("Invalid transaction type"),{status:422});
  if(req.query.categoryId){if(!mongoose.isValidObjectId(req.query.categoryId))throw Object.assign(new Error("Invalid category identifier"),{status:422});q.categoryId=new mongoose.Types.ObjectId(req.query.categoryId);}
  if(req.query.paymentMethod)q.paymentMethod=String(req.query.paymentMethod).slice(0,100);
  if(req.query.tag){if(String(req.query.tag).length>50)throw Object.assign(new Error("Tag filter is limited to 50 characters"),{status:422});q.tags=String(req.query.tag).trim().slice(0,50);}
  if(req.query.search){if(String(req.query.search).length>100)throw Object.assign(new Error("Search text is limited to 100 characters"),{status:422});const s=String(req.query.search).replace(/[.*+?^${}()|[\]\\]/g,"\\$&");q.$or=[{description:{$regex:s,$options:"i"}},{notes:{$regex:s,$options:"i"}},{tags:{$regex:s,$options:"i"}}];}
  if(req.query.from&&!dateOnly(req.query.from))throw Object.assign(new Error("Invalid start date"),{status:422});if(req.query.to&&!dateOnly(req.query.to))throw Object.assign(new Error("Invalid end date"),{status:422});if(req.query.from&&req.query.to&&req.query.from>req.query.to)throw Object.assign(new Error("Start date must not follow end date"),{status:422});
  if(req.query.from||req.query.to)q.date={};if(req.query.from)q.date.$gte=req.query.from;if(req.query.to)q.date.$lte=req.query.to;
  if(req.query.minAmount!==undefined||req.query.maxAmount!==undefined){q.amountMinor={};for(const key of ["minAmount","maxAmount"]){if(req.query[key]===undefined||req.query[key]==="")continue;const value=Number(req.query[key]),cents=Math.round(value*100);if(!Number.isFinite(value)||value<0||!Number.isSafeInteger(cents))throw Object.assign(new Error("Amount filters must be valid non-negative values"),{status:422});q.amountMinor[key==="minAmount"?"$gte":"$lte"]=cents;}if(q.amountMinor.$gte!==undefined&&q.amountMinor.$lte!==undefined&&q.amountMinor.$gte>q.amountMinor.$lte)throw Object.assign(new Error("Minimum amount must not exceed maximum amount"),{status:422});}
  return q;
}
function csvEscape(v){v=String(v);if(/^[=+@-]/.test(v))v="'"+v;return /[",\r\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v;}
function sanitizeCsv(v){return String(v).replace(/^[=+@-]/,"'$&");}

async function budgetSummary(req,res){const mk=monthKey(req.query.monthKey)||new Date().toISOString().slice(0,7);const budgets=await Budget.find({userId:req.user._id,monthKey:mk}).populate("categoryId","name");let totalBudgeted=0,totalSpent=0,warnings=0,exceeded=0;for(const b of budgets){totalBudgeted+=b.amountMinor;const rows=await Transaction.aggregate([{$match:{userId:req.user._id,categoryId:b.categoryId._id,date:{ $gte:`${mk}-01`,$lt:nextMonth(mk)}}},{$group:{_id:null,total:{$sum:"$amountMinor"}}}]);const spent=rows[0]?.total||0;totalSpent+=spent;if(spent>b.amountMinor)exceeded++;else if(spent/b.amountMinor*100>=b.alertThreshold)warnings++;}res.json({success:true,totalBudgetedMinor:totalBudgeted,totalSpentMinor:totalSpent,remainingMinor:totalBudgeted-totalSpent,warningCount:warnings,exceededCount:exceeded});}

async function runRecurring(req,res){
  const r=await Recurring.findOne({_id:req.params.id,userId:req.user._id});
  if(!r||!r.active)return error(res,r?409:404,r?"Recurring rule is paused":"Recurring rule not found");
  if(r.endDate&&r.nextRunDate>r.endDate)return error(res,409,"Recurring rule has ended");
  const key=`${r._id}:${r.nextRunDate}`;
  const fingerprintValue=crypto.createHash("sha256").update(key).digest("hex");
  const existing=await Transaction.findOne({userId:req.user._id,importFingerprint:fingerprintValue});
  if(!existing){
    try{
      await Transaction.create({userId:req.user._id,type:r.type,amountMinor:r.amountMinor,categoryId:r.categoryId,date:r.nextRunDate,description:r.description,paymentMethod:r.paymentMethod,notes:"Generated by recurring rule",tags:[],importFingerprint:fingerprintValue});
    }catch(e){
      if(e.code!==11000)throw e;
    }
  }
  const nextRunDate=advanceDate(r.nextRunDate,r.frequency);
  const updated=await Recurring.findOneAndUpdate(
    {_id:r._id,userId:req.user._id,active:true,nextRunDate:r.nextRunDate},
    {$set:{nextRunDate,endDate:r.endDate&&nextRunDate>r.endDate?r.endDate:r.endDate,active:r.endDate&&nextRunDate>r.endDate?false:true}},
    {new:true}
  );
  res.json({success:true,created:!existing,nextRunDate:updated?.nextRunDate||nextRunDate});
}

function advanceDate(date,frequency){
  const d=new Date(`${date}T00:00:00Z`);
  if(frequency==="weekly")d.setUTCDate(d.getUTCDate()+7);
  else if(frequency==="yearly")d.setUTCFullYear(d.getUTCFullYear()+1);
  else d.setUTCMonth(d.getUTCMonth()+1);
  return d.toISOString().slice(0,10);
}

function period(req){
  const today=new Date().toISOString().slice(0,10);
  const from=String(req.query.from||`${today.slice(0,7)}-01`),to=String(req.query.to||today);
  if(!dateOnly(from)||!dateOnly(to)||from>to)throw Object.assign(new Error("Invalid analytics date range"),{status:422});
  if((new Date(`${to}T00:00:00Z`)-new Date(`${from}T00:00:00Z`))/86400000>3660)throw Object.assign(new Error("Date range cannot exceed 10 years"),{status:422});
  return {from,to,toExclusive:addDays(to,1)};
}
function addDays(date,n){const d=new Date(`${date}T00:00:00Z`);d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10);}
function validMonth(value){const [y,m]=value.split("-").map(Number);return m>=1&&m<=12&&Number.isInteger(y);}

async function analyticsOverview(req,res){
  const p=period(req);
  const rows=await Transaction.aggregate([{$match:{userId:req.user._id,date:{$gte:p.from,$lt:p.toExclusive}}},{$group:{_id:"$type",total:{$sum:"$amountMinor"},count:{$sum:1}}}]);
  const income=rows.find(r=>r._id==="income")?.total||0,expense=rows.find(r=>r._id==="expense")?.total||0,count=rows.reduce((n,r)=>n+r.count,0);
  const net=income-expense,savingsRate=income>0?net/income*100:null;
  const start=new Date(`${p.from}T00:00:00Z`),end=new Date(`${p.to}T00:00:00Z`);
  const length=end-start+86400000;let priorFromKey,priorToKey=addDays(p.from,-1);
  if(req.query.comparisonMode==="calendarMonth")priorFromKey=previousMonth(p.from);
  else if(req.query.comparisonMode==="monthToDate"){priorFromKey=previousMonth(p.from);const previousLastDay=new Date(Date.UTC(Number(priorFromKey.slice(0,4)),Number(priorFromKey.slice(5,7)),0)).getUTCDate();priorToKey=addDays(priorFromKey,Math.min(Number(p.to.slice(-2)),previousLastDay)-1);}
  else priorFromKey=new Date(start-length).toISOString().slice(0,10);
  const prior=await Transaction.aggregate([{$match:{userId:req.user._id,date:{$gte:priorFromKey,$lt:addDays(priorToKey,1)}}},{$group:{_id:"$type",total:{$sum:"$amountMinor"}}}]);
  const priorIncome=prior.find(r=>r._id==="income")?.total||0,priorExpense=prior.find(r=>r._id==="expense")?.total||0;
  const daily=await Transaction.aggregate([{$match:{userId:req.user._id,type:"expense",date:{$gte:p.from,$lt:p.toExclusive}}},{$group:{_id:"$date",total:{$sum:"$amountMinor"}}},{$sort:{total:-1}},{$limit:1}]);
  res.json({success:true,period:{from:p.from,to:p.to,days:Math.round(length/86400000)},incomeMinor:income,expenseMinor:expense,netCashFlowMinor:net,savingsRate,transactionCount:count,incomeCount:rows.find(r=>r._id==="income")?.count||0,expenseCount:rows.find(r=>r._id==="expense")?.count||0,averageDailyExpenseMinor:Math.round(expense/(length/86400000)),comparison:{from:priorFromKey,to:priorToKey,incomeMinor:priorIncome,expenseMinor:priorExpense,netCashFlowMinor:priorIncome-priorExpense},highestExpenseMinor:daily[0]?.total||null});
}

async function analyticsCashflow(req,res){
  const p=period(req),granularity=["day","week","month"].includes(req.query.granularity)?req.query.granularity:"month";
  const rows=await Transaction.aggregate([{$match:{userId:req.user._id,date:{$gte:p.from,$lt:p.toExclusive}}},{$group:{_id:{date:"$date",type:"$type"},total:{$sum:"$amountMinor"}}},{$sort:{ "_id.date":1}}]);
  const buckets=new Map();
  for(const r of rows){
    const date=r._id.date;
    let key=date.slice(0,7);
    if(granularity==="day")key=date;
    if(granularity==="week"){const d=new Date(`${date}T00:00:00Z`);d.setUTCDate(d.getUTCDate()-d.getUTCDay());key=d.toISOString().slice(0,10);}
    if(!buckets.has(key))buckets.set(key,{period:key,incomeMinor:0,expenseMinor:0});
    buckets.get(key)[r._id.type==="income"?"incomeMinor":"expenseMinor"]+=r.total;
  }
  const items=[];const start=new Date(`${p.from}T00:00:00Z`),last=new Date(`${p.to}T00:00:00Z`);let cursor=new Date(start);
  while(cursor<=last){let key;if(granularity==="day")key=cursor.toISOString().slice(0,10);else if(granularity==="month")key=cursor.toISOString().slice(0,7);else{const week=new Date(cursor);week.setUTCDate(week.getUTCDate()-week.getUTCDay());key=week.toISOString().slice(0,10);}if(!buckets.has(key))buckets.set(key,{period:key,incomeMinor:0,expenseMinor:0});cursor.setUTCDate(cursor.getUTCDate()+(granularity==="day"?1:granularity==="week"?7:1));if(granularity==="month")cursor=new Date(Date.UTC(cursor.getUTCFullYear(),cursor.getUTCMonth()+1,1));}
  for(const bucket of buckets.values())items.push({...bucket,netMinor:bucket.incomeMinor-bucket.expenseMinor});
  items.sort((a,b)=>a.period.localeCompare(b.period));
  res.json({success:true,items,period:p,granularity});
}

async function analyticsCategory(req,res){
  const p=period(req),type=req.query.type==="income"?"income":"expense";
  const rows=await Transaction.aggregate([{$match:{userId:req.user._id,type,date:{$gte:p.from,$lt:p.toExclusive}}},{$group:{_id:"$categoryId",total:{$sum:"$amountMinor"},count:{$sum:1}}},{$sort:{total:-1}}]);
  const categories=await Category.find({_id:{$in:rows.map(r=>r._id)}});const map=new Map(categories.map(c=>[String(c._id),c]));
  const total=rows.reduce((n,r)=>n+r.total,0);
  const items=rows.map(r=>({...r,name:map.get(String(r._id))?.name||"Uncategorized",categoryId:r._id,amountMinor:r.total,percentage:total?r.total/total*100:0}));
  res.json({success:true,items,totalMinor:total,period:p,type});
}

async function analyticsTrend(req,res){
  const months=Math.min(12,Math.max(1,Number(req.query.months)||6));
  const now=new Date(),items=[];
  for(let i=months-1;i>=0;i--){
    const d=new Date(Date.UTC(now.getUTCFullYear(),now.getUTCMonth()-i,1));
    const mk=d.toISOString().slice(0,7),from=`${mk}-01`,next=new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,1)).toISOString().slice(0,10);
    const rows=await Transaction.aggregate([{$match:{userId:req.user._id,date:{$gte:from,$lt:next}}},{$group:{_id:"$type",total:{$sum:"$amountMinor"}}}]);
    const income=rows.find(r=>r._id==="income")?.total||0,expense=rows.find(r=>r._id==="expense")?.total||0;
    items.push({month:mk,incomeMinor:income,expenseMinor:expense,netMinor:income-expense,savingsRate:income>0?(income-expense)/income*100:null});
  }
  res.json({success:true,items});
}

async function analyticsTop(req,res){
  const p=period(req),limit=Math.min(10,Math.max(1,Number(req.query.limit)||5));
  const rows=await Transaction.aggregate([{$match:{userId:req.user._id,type:"expense",date:{$gte:p.from,$lt:p.toExclusive}}},{$group:{_id:"$categoryId",total:{$sum:"$amountMinor"},count:{$sum:1}}},{$sort:{total:-1}},{$limit:limit}]);
  const cats=await Category.find({_id:{$in:rows.map(r=>r._id)}});const map=new Map(cats.map(c=>[String(c._id),c]));
  res.json({success:true,items:rows.map(r=>({categoryId:r._id,name:map.get(String(r._id))?.name||"Uncategorized",amountMinor:r.total,count:r.count}))});
}

async function analyticsCalendar(req,res){
  const year=String(req.query.year||new Date().getUTCFullYear());if(!/^\d{4}$/.test(year))return error(res,422,"A valid calendar year is required");
  const from=dateOnly(req.query.from)||`${year}-01-01`,to=dateOnly(req.query.to)||`${Number(year)+1}-01-01`;
  if(from>to)return error(res,422,"Invalid calendar date range");
  const exclusive=addDays(to,1);const rows=await Transaction.aggregate([{$match:{userId:req.user._id,type:"expense",date:{$gte:from,$lt:exclusive}}},{$group:{_id:"$date",total:{$sum:"$amountMinor"}}},{$sort:{_id:1}}]);
  const totals=new Map(rows.map(r=>[r._id,r.total])),items=[];for(let d=new Date(`${from}T00:00:00Z`),end=new Date(`${to}T00:00:00Z`);d<=end;d.setUTCDate(d.getUTCDate()+1)){const date=d.toISOString().slice(0,10);items.push({date,amountMinor:totals.get(date)||0});}
  res.json({success:true,year,from,to,items});
}

async function insightsSummary(req,res){
  const mk=monthKey(req.query.monthKey)||new Date().toISOString().slice(0,7);
  const from=`${mk}-01`,to=nextMonth(mk);
  const rows=await Transaction.aggregate([{$match:{userId:req.user._id,date:{$gte:from,$lt:to}}},{$group:{_id:"$type",total:{$sum:"$amountMinor"},count:{$sum:1}}}]);
  const income=rows.find(r=>r._id==="income")?.total||0,expense=rows.find(r=>r._id==="expense")?.total||0;
  const count=rows.reduce((n,r)=>n+r.count,0);
  const historical=await Transaction.countDocuments({userId:req.user._id});
  const budgets=await Budget.countDocuments({userId:req.user._id,monthKey:mk});
  const list=await insightsForMonth(req.user._id,mk,req.user.dismissedInsights||[]);
  const summary=count?`Recorded ₹${(income/100).toLocaleString("en-IN")} in income and ₹${(expense/100).toLocaleString("en-IN")} in expenses for ${mk}.`: "No activity has been recorded for this month.";
  res.json({success:true,monthKey:mk,dataCoverage:{transactionCount:historical,budgetCount:budgets,insufficient:count===0},keyMetrics:{incomeMinor:income,expenseMinor:expense,netCashFlowMinor:income-expense,savingsRate:income>0?(income-expense)/income*100:null},summary,insights:list});
}

async function insightsList(req,res){
  const p=period(req),mk=p.from.slice(0,7);
  const list=await insightsForMonth(req.user._id,mk,req.user.dismissedInsights||[]);
  res.json({success:true,period:p,items:list});
}

async function insightsForMonth(userId,mk,dismissed){
  const from=`${mk}-01`,to=nextMonth(mk);
  const [budgets,cats,current,prior] = await Promise.all([
    Budget.find({userId,monthKey:mk}).populate("categoryId","name"),
    Category.find({userId,archived:false}),
    Transaction.aggregate([{$match:{userId,type:"expense",date:{$gte:from,$lt:to}}},{$group:{_id:"$categoryId",total:{$sum:"$amountMinor"},count:{$sum:1}}}]),
    Transaction.aggregate([{$match:{userId,type:"expense",date:{$gte:previousMonth(from),$lt:from}}},{$group:{_id:"$categoryId",total:{$sum:"$amountMinor"}}}])
  ]);
  const map=new Map(cats.map(c=>[String(c._id),c]));
  const insights=[];
  for(const b of budgets){
    const spent=(current.find(r=>String(r._id)===String(b.categoryId._id))?.total||0);
    if(spent===0)continue;
    const pct=spent/b.amountMinor*100;
    if(pct>=b.alertThreshold){
      const id=`budget:${mk}:${b._id}`;
      if(dismissed.includes(id))continue;
      insights.push({id,kind:"budget_risk",severity:pct>100?"warning":"info",title:`${b.categoryId.name} is ${pct>100?"over budget":"approaching its monthly limit"}`,summary:`You have used ${Math.round(pct)}% of the ${b.categoryId.name} budget.`,evidence:{spentMinor:spent,budgetMinor:b.amountMinor,percentUsed:pct},period:{from,to},action:{label:"Review budget",href:"/budgets"},calculationLabel:"Based on recorded expense transactions in the selected month"});
    }
  }
  for(const r of current){
    const priorSpent=prior.find(p=>String(p._id)===String(r._id))?.total||0;
    if(priorSpent>0&&r.total>priorSpent){
      const pct=(r.total-priorSpent)/priorSpent*100;
      const cat=map.get(String(r._id));
      if(pct>=20){
        const id=`spending:${mk}:${r._id}`;
        if(dismissed.includes(id))continue;
        insights.push({id,kind:"spending_change",severity:"info",title:`${cat?.name||"Category"} spend increased`,summary:`Spend is ${Math.round(pct)}% higher than the previous comparable month.`,evidence:{currentMinor:r.total,priorMinor:priorSpent,absoluteChangeMinor:r.total-priorSpent,percentChange:pct},period:{from,to},action:{label:"Review transactions",href:`/transactions?categoryId=${r._id}`},calculationLabel:"Compared with the immediately preceding calendar month"});
      }
    }
  }
  const recurring=await Recurring.countDocuments({userId,active:true});
  if(recurring>0){
    const id=`recurring:${mk}`;
    if(!dismissed.includes(id))insights.push({id,kind:"recurring_commitment",severity:"info",title:`${recurring} recurring commitment${recurring===1?"":"s"} active`,summary:"These rules may repeat in your monthly spending.",evidence:{activeRuleCount:recurring},period:{from,to},action:{label:"Review recurring payments",href:"/recurring"},calculationLabel:"Based on active recurring rules created or confirmed for this account"});
  }
  if(insights.length===0){
    insights.push({id:`coverage:${mk}`,kind:"data_coverage",severity:"info",title:"Not enough history yet",summary:"Add several weeks of income and expense activity to generate stronger period comparisons.",evidence:{currentTransactionCount:current.reduce((n,r)=>n+r.count,0)},period:{from,to},action:{label:"Add a transaction",href:"/transactions"},calculationLabel:"FinTrack requires enough recorded history before making a supported conclusion"});
  }
  return insights;
}

function previousMonth(from){
  const d=new Date(`${from}T00:00:00Z`);
  d.setUTCMonth(d.getUTCMonth()-1);
  return d.toISOString().slice(0,10);
}
