"use strict";(()=>{var e={};e.id=224,e.ids=[224],e.modules={399:e=>{e.exports=require("next/dist/compiled/next-server/app-page.runtime.prod.js")},517:e=>{e.exports=require("next/dist/compiled/next-server/app-route.runtime.prod.js")},2860:(e,t,n)=>{n.r(t),n.d(t,{originalPathname:()=>x,patchFetch:()=>b,requestAsyncStorage:()=>g,routeModule:()=>f,serverHooks:()=>_,staticGenerationAsyncStorage:()=>h});var r={};n.r(r),n.d(r,{POST:()=>m,maxDuration:()=>c,runtime:()=>u});var i=n(3278),a=n(5002),o=n(4877),s=n(1309),p=n(4766);let l={demolition:{trade:"Demolition",unit:"sq ft",unit_price:5,description:"Demolition and debris removal"},framing:{trade:"Framing",unit:"sq ft",unit_price:12,description:"Wood framing labor and material"},electrical:{trade:"Electrical",unit:"point",unit_price:150,description:"Electrical rough and finish per point (outlet/switch/fixture)"},plumbing:{trade:"Plumbing",unit:"fixture",unit_price:200,description:"Plumbing rough and finish per fixture"},drywall:{trade:"Drywall",unit:"sq ft",unit_price:4,description:"Drywall hang, tape, and finish"},painting:{trade:"Painting",unit:"sq ft",unit_price:3,description:"Interior painting, two coats"},flooring:{trade:"Flooring",unit:"sq ft",unit_price:8,description:"Flooring material and labor"},tile:{trade:"Tile",unit:"sq ft",unit_price:15,description:"Tile installation, material and labor"},cabinets:{trade:"Cabinets",unit:"lf",unit_price:300,description:"Cabinetry per linear foot"},countertops:{trade:"Countertops",unit:"sq ft",unit_price:75,description:"Countertops material and install"}},u="nodejs",c=60,d=`You are an expert construction estimator analyzing architectural plans for a Los Angeles County contractor.

Analyze the provided plan images/PDFs and extract:
- The project type (residential remodel, new construction, addition, commercial, etc.)
- Rooms or areas shown
- Trades that will be needed
- Quantities you can read or reasonably infer (square footage, linear feet, fixture/outlet/point counts)
- Any key specs or notes called out on the plans

Return ONLY a JSON object — no prose, no markdown fences. Schema:

{
  "project_type": string,
  "rooms": string[],
  "trades": string[],
  "key_specs": string[],
  "quantities": [
    { "rate_key": "demolition" | "framing" | "electrical" | "plumbing" | "drywall" | "painting" | "flooring" | "tile" | "cabinets" | "countertops",
      "quantity": number,
      "description": string }
  ],
  "notes": string
}

Rules:
- Use only the rate_key values listed above. Skip trades that don't map to one.
- "quantity" must be a number in the unit implied by the rate_key:
    demolition/framing/drywall/painting/flooring/tile/countertops → square feet
    electrical → point count (each outlet, switch, fixture = 1 point)
    plumbing  → fixture count
    cabinets  → linear feet
- If you cannot determine a quantity from the plans, omit that entry rather than guessing wildly. A rough estimate clearly noted in "description" is fine.
- "notes" should briefly explain assumptions or anything unclear from the plans.`;async function y(e){let t=await fetch(e);return t.ok?{media_type:t.headers.get("content-type")??"application/octet-stream",data:Buffer.from(await t.arrayBuffer()).toString("base64")}:null}async function m(e){let t,n,r;if(!process.env.ANTHROPIC_API_KEY)return s.NextResponse.json({error:"ANTHROPIC_API_KEY is not configured."},{status:500});try{t=await e.json()}catch{return s.NextResponse.json({error:"Invalid JSON body."},{status:400})}let i=t.plan_urls?.filter(e=>"string"==typeof e);if(!i||0===i.length)return s.NextResponse.json({error:"plan_urls must be a non-empty array."},{status:400});let a=(await Promise.all(i.map(y))).filter(e=>null!==e);if(0===a.length)return s.NextResponse.json({error:"Could not fetch any of the plan files."},{status:400});let o=new p.ZP({apiKey:process.env.ANTHROPIC_API_KEY});try{n=await o.messages.create({model:"claude-sonnet-4-20250514",max_tokens:2048,system:d,messages:[{role:"user",content:function(e){let t=[];return e.forEach((e,n)=>{t.push({type:"text",text:`Plan ${n+1}:`}),"application/pdf"===e.media_type?t.push({type:"document",source:{type:"base64",media_type:"application/pdf",data:e.data}}):e.media_type.startsWith("image/")&&t.push({type:"image",source:{type:"base64",media_type:e.media_type,data:e.data}})}),t.push({type:"text",text:"Analyze these plans and respond with the JSON object described in the system prompt."}),t}(a)}]})}catch(t){let e=t instanceof Error?t.message:"Claude request failed.";return s.NextResponse.json({error:e},{status:502})}let u=n.content.find(e=>"text"===e.type),c=u&&"text"===u.type?u.text:"";try{r=JSON.parse(function(e){let t=e.match(/```(?:json)?\s*([\s\S]*?)```/);if(t)return t[1].trim();let n=e.indexOf("{"),r=e.lastIndexOf("}");return -1!==n&&-1!==r&&r>n?e.slice(n,r+1):e}(c))}catch{return s.NextResponse.json({error:"Claude did not return valid JSON. Raw response included for debugging.",raw:c},{status:502})}let m=Array.isArray(r.quantities)?r.quantities:[],f=function(e,t={}){let n=[];for(let r of e){let e=l[r.rate_key];if(!e)continue;let i=t[r.rate_key]??{};n.push({trade:i.trade??e.trade,description:r.description??i.description??e.description,quantity:r.quantity,unit:i.unit??e.unit,unit_price:i.unit_price??e.unit_price,rate_key:r.rate_key})}return n}(m.filter(e=>e&&"string"==typeof e.rate_key&&e.rate_key in l).map(e=>({rate_key:e.rate_key,quantity:Number(e.quantity)||0,description:e.description}))),g={project_type:r.project_type??"",rooms:r.rooms??[],trades:r.trades??[],key_specs:r.key_specs??[],quantities:m,notes:r.notes??"",suggested_line_items:f};return s.NextResponse.json(g)}let f=new i.AppRouteRouteModule({definition:{kind:a.x.APP_ROUTE,page:"/api/analyze-plans/route",pathname:"/api/analyze-plans",filename:"route",bundlePath:"app/api/analyze-plans/route"},resolvedPagePath:"/home/openclaw/Projects/estimatepro/app/api/analyze-plans/route.ts",nextConfigOutput:"standalone",userland:r}),{requestAsyncStorage:g,staticGenerationAsyncStorage:h,serverHooks:_}=f,x="/api/analyze-plans/route";function b(){return(0,o.patchFetch)({serverHooks:_,staticGenerationAsyncStorage:h})}}};var t=require("../../../webpack-runtime.js");t.C(e);var n=e=>t(t.s=e),r=t.X(0,[787,833,381],()=>n(2860));module.exports=r})();