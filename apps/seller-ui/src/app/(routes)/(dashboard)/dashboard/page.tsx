"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { ResponsiveContainer, AreaChart, Area, CartesianGrid, XAxis, YAxis, Tooltip,
  PieChart, Pie, Cell } from "recharts";
import { ComposableMap, Geographies, Geography } from "react-simple-maps";
import { DollarSign, ShoppingBag, Package, Users, Store, RefreshCw, Search,
  Smartphone, Monitor, Tablet, Globe, ChevronLeft, ChevronRight } from "lucide-react";
import { useSeller } from "@/hooks/useSeller";
import axiosInstance from "@/utils/axiosInstance";

type Distribution = { name: string; value: number; percentage: number };
type Stats = {
  currency: string;
  period: {days: number; from: string; to: string; timezone: string};
  summary: {totalRevenue:number;totalOrders:number;paidOrders:number;totalVisitors:number;totalProducts:number;followersCount:number;totalSales:number};
  revenue: {date:string;revenue:number;orders:number}[];
  deviceUsage: Distribution[];
  visitorDistribution: Distribution[];
  recentOrders: {id:string;total:number;status:string;deliveryStatus:string;createdAt:string;customer:{name:string;avatar?:{url:string}|null}}[];
};
const theme = {
  primary:"var(--color-primary, #e37937)", border:"var(--color-border, #e5e7eb)",
  background:"var(--color-background, #ffffff)", muted:"var(--color-muted-text, #9a9a9a)",
  text:"var(--color-primary-text, #171717)",
};
const tooltipStyle = {backgroundColor:theme.background,border:"1px solid "+theme.border,borderRadius:8,color:theme.text};
const deviceColors: Record<string,string> = { Mobile:"#e37937",Desktop:"#2563eb",Tablet:"#10b981",Unknown:"#9ca3af" };
const deviceColor = (name:string) => deviceColors[name] ?? "#9ca3af";
const panel="min-w-0 rounded-xl border border-border bg-background p-5";
const btn="inline-flex items-center justify-center gap-2 rounded-lg border border-border bg-background px-3 py-2 text-sm font-medium text-primary-text hover:border-primary hover:text-primary disabled:opacity-50";
const currency = (amount:number, code="USD") => new Intl.NumberFormat("en-US",{style:"currency",currency:code}).format(amount);
const formatDate=(value:string)=>new Date(value).toLocaleDateString("en-GB",{day:"numeric",month:"short",year:"numeric",timeZone:"UTC"});
const dayTick=(value:string)=>new Date(value+"T00:00:00Z").toLocaleDateString("en-GB",{day:"numeric",month:"short",timeZone:"UTC"});
const GEO_URL="https://cdn.jsdelivr.net/npm/world-atlas@2/countries-110m.json";
const aliases:Record<string,string>={
  "united states of america":"united states","usa":"united states","us":"united states",
  "uk":"united kingdom","gb":"united kingdom","uae":"united arab emirates","ae":"united arab emirates",
  "eg":"egypt","sa":"saudi arabia","jo":"jordan","ksa":"saudi arabia",
  "czech republic":"czechia","russian federation":"russia","south korea":"south korea",
};
const countryKey=(v:string)=>aliases[v.trim().toLowerCase()]??v.trim().toLowerCase();
const Empty=({children}:{children:ReactNode})=><div className="flex min-h-40 items-center justify-center text-center text-sm text-secondary-text">{children}</div>;

function SummaryCard({label,value,hint,icon}:{label:string;value:string;hint:string;icon:ReactNode}) {
  return <article className={panel}><div className="flex items-center justify-between gap-3"><p className="text-sm text-secondary-text">{label}</p><div className="flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary">{icon}</div></div><p className="mt-3 break-words text-2xl font-semibold text-primary-text">{value}</p><p className="mt-2 text-xs text-secondary-text">{hint}</p></article>;
}
function VisitorMap({data}:{data:Distribution[]}) {
  const [hover,setHover]=useState("");
  const countryMap=new Map<string,number>();
  for(const item of data){const key=countryKey(item.name);countryMap.set(key,(countryMap.get(key)??0)+item.value);}
  const max=Math.max(1,...countryMap.values());
  const total=data.reduce((s,x)=>s+x.value,0);
  return <section className={panel}>
    <div className="mb-4 flex flex-wrap items-center justify-between gap-2"><div><h2 className="text-lg font-semibold text-primary-text">Visitor Distribution</h2><p className="mt-1 text-sm text-secondary-text">Signed-in visitors by reported country</p></div><Globe size={22} className="text-primary"/></div>
    {!total?<Empty>No visitor locations recorded for this period.</Empty>:
      <div className="grid items-center gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(180px,1fr)]">
        <div className="min-w-0 rounded-lg bg-surface/60 p-2">
          <ComposableMap projection="geoEqualEarth" width={800} height={410} style={{width:"100%",height:"auto"}}>
            <Geographies geography={GEO_URL}>
              {({geographies})=>geographies.map(geo=>{
                const name=String(geo.properties?.name??"");
                const n=countryMap.get(countryKey(name))??0;
                return <Geography key={geo.rsmKey} geography={geo}
                  fill={n?"#e37937":"#dbe1e7"} fillOpacity={n?0.35+0.65*n/max:0.9}
                  stroke="#fff" strokeWidth={0.45}
                  onMouseEnter={()=>setHover(name+": "+n+" visitors")} onMouseLeave={()=>setHover("")}
                  />;
              })}
            </Geographies>
          </ComposableMap>
          <p className="min-h-5 text-center text-xs text-secondary-text">{hover||"Hover on the map to see visitor counts."}</p>
        </div>
        <div className="max-h-72 space-y-4 overflow-y-auto">
          {[...data].sort((a,b)=>b.value-a.value).map(item=><div key={item.name}><div className="mb-1.5 flex justify-between gap-2 text-sm"><span className="text-primary-text">{item.name}</span><span className="shrink-0 font-medium text-secondary-text">{item.value} · {item.percentage}%</span></div><div className="h-2 overflow-hidden rounded-full bg-surface"><div className="h-full rounded-full bg-primary" style={{width:Math.max(0,Math.min(100,item.percentage))+"%"}}/></div></div>)}
        </div>
      </div>}
  </section>;
}
const statusClass=(value:string)=>["paid","succeeded","completed","delivered"].includes(value.toLowerCase())
  ?"border-green-200 bg-green-50 text-green-700"
  :["pending","ordered","packed"].includes(value.toLowerCase())
  ?"border-amber-200 bg-amber-50 text-amber-700"
  :["failed","cancelled","canceled"].includes(value.toLowerCase())
  ?"border-red-200 bg-red-50 text-red-700"
  :"border-blue-200 bg-blue-50 text-blue-700";

export default function SellerStatisticsPage(){
  const {seller,isLoading:sellerLoading}=useSeller() as {seller?:{id?:string}|null;isLoading?:boolean};
  const sellerId=seller?.id;
  const [days,setDays]=useState<7|30|90>(30);
  const [search,setSearch]=useState("");
  const [page,setPage]=useState(1);
  const q=useQuery({
    queryKey:["my-shop-statistics",sellerId,days],enabled:Boolean(sellerId),
    queryFn:async()=>(await axiosInstance.get<Stats>("/products/my-shop/statistics",{params:{days}})).data,
    staleTime:30000,retry:1,
  });
  if(sellerLoading||(sellerId&&q.isLoading))return <main className="space-y-4 p-5"><div className="grid gap-3 sm:grid-cols-4">{[1,2,3,4].map(i=><div key={i} className="h-28 animate-pulse rounded-lg bg-border"/>)}</div><div className="h-72 animate-pulse rounded-lg bg-border"/></main>;
  if(!sellerId||q.isError||!q.data)return <main className="p-5"><div className={panel+" text-center"}><h2 className="font-semibold text-primary-text">Statistics unavailable</h2><p className="mt-2 text-sm text-secondary-text">{sellerId?"Unable to load shop analytics.":"Sign in with a seller account."}</p>{sellerId&&<button className={btn+" mt-3"} onClick={()=>void q.refetch()}>Retry</button>}</div></main>;
  const d=q.data, summary=d.summary, filtered=d.recentOrders.filter(o=>[o.id,o.customer.name,o.status,o.deliveryStatus].some(x=>x.toLowerCase().includes(search.toLowerCase().trim())));
  const lastPage=Math.max(1,Math.ceil(filtered.length/5)), current=Math.min(page,lastPage);
  const deviceTotal=d.deviceUsage.reduce((sum,x)=>sum+x.value,0);
  const recent=filtered.slice((current-1)*5,current*5);
  return <main className="min-h-screen min-w-0 space-y-6 bg-surface p-4 md:p-6 lg:p-8">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div><h1 className="text-2xl font-semibold text-primary-text">Statistics</h1><p className="mt-1 text-sm text-secondary-text">Sales performance and audience insights for your shop.</p></div>
      <div className="flex items-center gap-2">
        <select aria-label="Statistics period" className={btn} value={days} onChange={e=>{setDays(Number(e.target.value) as 7|30|90);setPage(1);}}>
          <option value={7}>Last 7 days</option><option value={30}>Last 30 days</option><option value={90}>Last 90 days</option>
        </select>
        <button className={btn} aria-label="Refresh statistics" disabled={q.isFetching} onClick={()=>void q.refetch()}><RefreshCw size={18} className={q.isFetching?"animate-spin":""}/></button>
      </div>
    </div>
    <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <SummaryCard label="Total Revenue" value={currency(summary.totalRevenue,d.currency)} hint="Paid orders · before platform fees" icon={<DollarSign size={20}/>}/>
      <SummaryCard label="Total Orders" value={String(summary.totalOrders)} hint={summary.paidOrders+" paid orders in selected period"} icon={<ShoppingBag size={20}/>}/>
      <SummaryCard label="Total Products" value={String(summary.totalProducts)} hint="Current non-deleted products" icon={<Package size={20}/>}/>
      <SummaryCard label="Unique Visitors" value={String(summary.totalVisitors)} hint="Signed-in visitors · latest visit in period" icon={<Users size={20}/>}/>
    </section>
    <div className="grid gap-5 xl:grid-cols-3">
      <section className={panel+" xl:col-span-2"}>
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-lg font-semibold text-primary-text">Revenue</h2><p className="mt-1 text-sm text-secondary-text">{formatDate(d.period.from)} – {formatDate(d.period.to)} · UTC</p></div><span className="rounded-lg bg-primary/10 px-3 py-2 text-xs font-medium text-primary">Last {days} Days</span></div>
        {summary.paidOrders===0 ? <Empty>No paid revenue for the selected dates.</Empty> : <div className="h-[300px] w-full">
          <ResponsiveContainer width="100%" height="100%"><AreaChart data={d.revenue} margin={{top:14,right:12,left:0,bottom:5}}>
            <defs><linearGradient id="sellerRevenueFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#e37937" stopOpacity={0.45}/><stop offset="100%" stopColor="#e37937" stopOpacity={0.03}/></linearGradient></defs>
            <CartesianGrid vertical={false} strokeDasharray="3 3" stroke={theme.border}/>
            <XAxis dataKey="date" tickFormatter={dayTick} tick={{fill:theme.muted,fontSize:11}} tickLine={false} axisLine={false} minTickGap={22}/>
            <YAxis tick={{fill:theme.muted,fontSize:11}} tickFormatter={v=>"$"+v} width={65} axisLine={false} tickLine={false} domain={[0,"auto"]}/>
            <Tooltip contentStyle={tooltipStyle} labelFormatter={v=>dayTick(String(v))} formatter={value=>[currency(Number(value),d.currency),"Revenue"]}/>
            <Area type="monotone" dataKey="revenue" stroke="#e37937" strokeWidth={2.5} fill="url(#sellerRevenueFill)" dot={false} activeDot={{r:5}}/>
          </AreaChart></ResponsiveContainer>
        </div>}
      </section>
      <section className={panel}>
        <h2 className="text-lg font-semibold text-primary-text">Device Usage</h2><p className="mt-1 text-sm text-secondary-text">Devices used by recorded visitors</p>
        {deviceTotal===0?<Empty>No device usage recorded.</Empty>:<>
          <div className="h-[230px]"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={d.deviceUsage} dataKey="value" nameKey="name" innerRadius={56} outerRadius={83} paddingAngle={4} strokeWidth={0}>{d.deviceUsage.map(item=><Cell key={item.name} fill={deviceColor(item.name)}/>)}</Pie><Tooltip contentStyle={tooltipStyle}/></PieChart></ResponsiveContainer></div>
          <div className="space-y-3">{d.deviceUsage.map(item=>{const Icon=item.name==="Mobile"?Smartphone:item.name==="Desktop"?Monitor:item.name==="Tablet"?Tablet:Globe;return <div key={item.name} className="flex items-center justify-between gap-2 text-sm"><div className="flex items-center gap-2 text-primary-text"><Icon size={17} style={{color:deviceColor(item.name)}}/>{item.name}</div><span className="font-semibold text-primary-text">{item.percentage}%</span></div>;})}</div>
        </>}
      </section>
    </div>
    <VisitorMap data={d.visitorDistribution}/>
    <section className={panel}>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-lg font-semibold text-primary-text">Recent Orders</h2><p className="mt-1 text-sm text-secondary-text">Latest 10 orders in this period</p></div>
        <div className="flex items-center gap-2"><label className="flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-secondary-text"><Search size={17}/><input type="search" aria-label="Search recent orders" placeholder="Search orders..." value={search} onChange={e=>{setSearch(e.target.value);setPage(1);}} className="min-w-0 bg-transparent text-sm outline-none"/></label><Link href="/orders" className={btn}>View all</Link></div>
      </div>
      <div className="overflow-x-auto"><table className="w-full min-w-[680px] text-left text-sm">
        <thead className="border-y border-border bg-surface text-xs text-secondary-text"><tr>{["Order ID","Customer","Amount","Payment","Delivery","Date"].map(label=><th scope="col" key={label} className="whitespace-nowrap px-4 py-3 font-medium">{label}</th>)}</tr></thead>
        <tbody className="divide-y divide-border">{recent.map(o=><tr key={o.id} className="text-primary-text hover:bg-surface/50"><td className="px-4 py-4 font-semibold">#{o.id.slice(-6).toUpperCase()}</td><td className="px-4 py-4">{o.customer.name}</td><td className="px-4 py-4 font-semibold">{currency(o.total,d.currency)}</td><td className="px-4 py-4"><span className={"inline-flex whitespace-nowrap rounded-full border px-2.5 py-1 text-xs font-medium "+statusClass(o.status)}>{o.status}</span></td><td className="px-4 py-4"><span className={"inline-flex whitespace-nowrap rounded-full border px-2.5 py-1 text-xs font-medium "+statusClass(o.deliveryStatus)}>{o.deliveryStatus}</span></td><td className="whitespace-nowrap px-4 py-4 text-secondary-text">{formatDate(o.createdAt)}</td></tr>)}
        {!recent.length&&<tr><td colSpan={6}><Empty>{search?"No matching orders.":"No recent orders."}</Empty></td></tr>}</tbody>
      </table></div>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-sm text-secondary-text"><span>{filtered.length} orders</span><div className="flex items-center gap-2">
        <button className={btn} aria-label="Previous page" disabled={current<=1} onClick={()=>setPage(current-1)}><ChevronLeft size={16}/></button>
        <span>Page {current} of {lastPage}</span><button className={btn} aria-label="Next page" disabled={current>=lastPage} onClick={()=>setPage(current+1)}><ChevronRight size={16}/></button>
      </div></div>
    </section>
    <div className="flex flex-wrap items-center gap-5 rounded-xl border border-border bg-background p-4 text-sm text-secondary-text"><span className="inline-flex items-center gap-2"><Store size={17} className="text-primary"/> {summary.followersCount} total followers</span><span className="inline-flex items-center gap-2"><Package size={17} className="text-primary"/> {summary.totalSales} lifetime units sold</span></div>
  </main>;
}
