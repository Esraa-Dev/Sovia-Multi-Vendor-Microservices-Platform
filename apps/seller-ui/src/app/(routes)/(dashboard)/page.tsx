"use client";

import { useState, useRef, type FormEvent, type ChangeEvent } from "react";
import Link from "next/link";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Camera, Store, Pencil, MapPin, Clock, CalendarDays, Globe, Users, Star,
  PackageOpen, Tag, MessageSquare, Plus, BarChart3, X, ChevronLeft, ChevronRight,
  ExternalLink, Loader2, RefreshCw } from "lucide-react";
import axiosInstance from "@/utils/axiosInstance";
import { useSeller } from "@/hooks/useSeller";

type SocialLink = { platform: string; url: string };
type Tab = "products" | "offers" | "reviews";
type ImageInfo = { id?: string; url: string };
type Shop = {
  id: string; name: string; category: string; bio?: string | null;
  coverBanner?: string | null; avatar?: ImageInfo | null;
  address?: string | null; opening_hours?: string | null; website?: string | null;
  social_links?: Record<string, string> | SocialLink[] | null;
  rating?: number | null; createdAt: string;
};
type Profile = {
  shop: Shop; productsCount: number; offersCount: number;
  reviewsCount: number; followersCount: number;
};
type Product = {
  id: string; title: string; category: string; sale_price: number;
  regular_price: number; stock: number; status: string;
  images?: ImageInfo[]; ending_date?: string | null;
};
type Review = {
  id: string; rating: number; reviews?: string | null; createdAt: string;
  user?: { name: string; avatar?: ImageInfo | null } | null;
};
type Content = {
  tab: Tab; items: (Product | Review)[];
  pagination: { page: number; limit: number; total: number; totalPages: number };
};
type Draft = {
  name: string; bio: string; address: string; opening_hours: string;
  website: string; social_links: SocialLink[];
};

const money = (v: number) => new Intl.NumberFormat("en-US", {
  style: "currency", currency: "USD",
}).format(v);
const date = (v?: string | null) => v && !Number.isNaN(Date.parse(v))
  ? new Date(v).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })
  : "Not set";
const safeUrl = (url?: string | null): string | undefined => {
  if (!url) return;
  try {
    const parsed = new URL(url);
    return ["http:", "https:"].includes(parsed.protocol) ? parsed.href : undefined;
  } catch { return; }
};
const normalizeLinks = (links: Shop["social_links"]): SocialLink[] => {
  if (!links) return [];
  if (Array.isArray(links)) return links.filter(x => typeof x?.platform === "string" && typeof x?.url === "string");
  return Object.entries(links).filter(([,url]) => typeof url === "string").map(([platform,url]) => ({ platform,url }));
};
const message = (err: unknown) => {
  const e = err as { response?: { data?: { message?: string } }; message?: string };
  return e?.response?.data?.message || e?.message || "Something went wrong. Please try again.";
};
const getBase64 = (file: File): Promise<string> => new Promise((resolve,reject) => {
  const reader = new FileReader();
  reader.onload = () => resolve(String(reader.result));
  reader.onerror = () => reject(new Error("Unable to read image"));
  reader.readAsDataURL(file);
});
const panel = "rounded-xl border border-border bg-background";
const btn = "inline-flex items-center justify-center gap-2 rounded-lg border border-border bg-background px-4 py-2 text-sm font-medium text-primary-text transition hover:border-primary hover:text-primary disabled:opacity-50";
const primary = "inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white transition hover:bg-primary-hover disabled:opacity-50";
const input = "w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm text-primary-text outline-none focus:border-primary";
const imageClass = "h-full w-full object-cover";

function ShopAvatar({ shop }: {shop: Shop}) {
  const url = safeUrl(shop.avatar?.url);
  return url
    ? <img src={url} alt={shop.name} className={imageClass}/>
    : <div className="flex h-full w-full items-center justify-center bg-primary/10 text-primary"><Store size={42}/></div>;
}

function Empty({ tab }: {tab: Tab}) {
  const Icon = tab === "products" ? PackageOpen : tab === "offers" ? Tag : MessageSquare;
  return <div className="flex min-h-64 flex-col items-center justify-center gap-3 p-8 text-center">
    <div className="rounded-2xl bg-primary/10 p-5 text-primary"><Icon size={36}/></div>
    <h3 className="text-base font-semibold text-primary-text">No {tab} available yet</h3>
    {tab !== "reviews" ? <>
      <p className="text-sm text-secondary-text">{tab === "products" ? "Add your first product to your shop." : "Create an offer to attract new customers."}</p>
      <Link className={primary} href={tab === "products" ? "/create-product" : "/create-event"}><Plus size={16}/>{tab === "products" ? "Add Product" : "Create Offer"}</Link>
    </> : <p className="text-sm text-secondary-text">Customer reviews will appear here.</p>}
  </div>;
}
function ProductCard({ item }: {item: Product}) {
  const url = safeUrl(item.images?.[0]?.url);
  return <article className="overflow-hidden rounded-xl border border-border bg-background">
    <div className="relative aspect-square bg-surface">
      {url ? <img src={url} alt={item.title} className={imageClass}/> :
        <div className="flex h-full items-center justify-center text-secondary-text"><PackageOpen size={34}/></div>}
      <span className="absolute right-2 top-2 rounded-md bg-background px-2 py-1 text-xs font-medium text-primary-text">{item.status}</span>
    </div>
    <div className="space-y-2 p-3">
      <p className="truncate text-xs text-secondary-text">{item.category}</p>
      <h3 className="line-clamp-2 text-sm font-semibold text-primary-text">{item.title}</h3>
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-semibold text-primary">{money(item.sale_price)}</span>
        {item.regular_price > item.sale_price && <span className="text-xs text-secondary-text line-through">{money(item.regular_price)}</span>}
      </div>
      <p className={"text-xs " + (item.stock > 0 ? "text-green-600" : "text-red-600")}>{item.stock > 0 ? item.stock + " in stock" : "Out of stock"}</p>
      {item.ending_date && <p className="text-xs text-secondary-text">Ends {date(item.ending_date)}</p>}
    </div>
  </article>;
}
function ReviewCard({ item }: {item: Review}) {
  const avatar = safeUrl(item.user?.avatar?.url);
  return <article className="rounded-xl border border-border p-4">
    <div className="flex items-center gap-3">
      <div className="flex size-10 items-center justify-center overflow-hidden rounded-full bg-primary/10 font-semibold text-primary">
        {avatar ? <img src={avatar} alt="" className={imageClass}/> : (item.user?.name?.[0] ?? "U")}
      </div>
      <div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold text-primary-text">{item.user?.name || "Customer"}</p><p className="text-xs text-secondary-text">{date(item.createdAt)}</p></div>
      <span className="inline-flex items-center gap-1 text-sm font-semibold text-primary"><Star size={15} fill="currentColor"/>{item.rating.toFixed(1)}</span>
    </div>
    {item.reviews && <p className="mt-3 whitespace-pre-wrap break-words text-sm text-secondary-text">{item.reviews}</p>}
  </article>;
}

export default function SellerMainPage() {
  const { seller, isLoading: sellerLoading } = useSeller() as {seller?: {id?:string} | null; isLoading?: boolean};
  const sellerId = seller?.id;
  const qc = useQueryClient();
  const [tab,setTab] = useState<Tab>("products");
  const [page,setPage] = useState(1);
  const [draft,setDraft] = useState<Draft | null>(null);
  const [error,setError] = useState("");
  const [notice,setNotice] = useState("");
  const coverRef = useRef<HTMLInputElement>(null);
  const avatarRef = useRef<HTMLInputElement>(null);

  const profileQuery = useQuery({
    queryKey: ["my-shop",sellerId], enabled: Boolean(sellerId),
    queryFn: async () => (await axiosInstance.get<Profile>("/products/my-shop")).data,
    retry: 1, staleTime: 20000,
  });
  const contentQuery = useQuery({
    queryKey: ["my-shop-content",sellerId,tab,page],
    enabled: Boolean(sellerId && profileQuery.data?.shop.id),
    queryFn: async () => (await axiosInstance.get<Content>("/products/my-shop/content", {params:{tab,page,limit:12}})).data,
    retry: 1,
  });
  const refresh = async () => {
    await Promise.all([
      qc.invalidateQueries({queryKey:["my-shop",sellerId]}),
      qc.invalidateQueries({queryKey:["my-shop-content",sellerId]}),
      qc.invalidateQueries({queryKey:["my-shop-statistics",sellerId]}),
    ]);
  };
  const profileMutation = useMutation({
    mutationFn: async (data: Draft) => (await axiosInstance.patch("/products/my-shop",data)).data,
    onSuccess: async () => { setDraft(null); setNotice("Shop profile updated."); await refresh(); },
    onError: (e) => setError(message(e)),
  });
  const uploadMutation = useMutation({
    mutationFn: async ({file,kind}: {file: File; kind:"cover"|"avatar"}) => {
      if (!["image/jpeg","image/png","image/webp"].includes(file.type)) throw new Error("Use JPEG, PNG or WebP.");
      if (file.size > 5*1024*1024) throw new Error("Maximum image size is 5 MB.");
      return (await axiosInstance.patch("/products/my-shop/"+kind,{fileName:await getBase64(file)})).data;
    },
    onSuccess: async () => {setNotice("Shop image updated."); await refresh();},
    onError: e=>setError(message(e)),
  });

  if (sellerLoading || (sellerId && profileQuery.isLoading)) return <main className="space-y-5 p-5"><div className="h-64 animate-pulse rounded-xl bg-border"/><div className="h-56 animate-pulse rounded-xl bg-border"/></main>;
  if (!sellerId || profileQuery.isError || !profileQuery.data) return <main className="p-5"><div className={panel+" p-8 text-center"}>
    <h2 className="font-semibold text-primary-text">Shop profile unavailable</h2>
    <p className="mt-2 text-sm text-secondary-text">{!sellerId ? "Sign in with your seller account." : message(profileQuery.error)}</p>
    {sellerId && <button className={btn+" mt-4"} onClick={()=>void profileQuery.refetch()}><RefreshCw size={16}/> Retry</button>}
  </div></main>;

  const data=profileQuery.data, shop=data.shop, cover=safeUrl(shop.coverBanner);
  const socials=normalizeLinks(shop.social_links);
  const startEdit=()=>{setError("");setNotice("");setDraft({
    name:shop.name,bio:shop.bio??"",address:shop.address??"",
    opening_hours:shop.opening_hours??"",website:shop.website??"",
    social_links:normalizeLinks(shop.social_links).map(x=>({...x})),
  });};
  const pick=(e:ChangeEvent<HTMLInputElement>,kind:"cover"|"avatar")=>{
    const file=e.target.files?.[0];e.target.value="";if(!file)return;
    setNotice("");setError("");uploadMutation.mutate({file,kind});
  };
  const submit=(e:FormEvent)=>{e.preventDefault();if(!draft)return;setError("");
    profileMutation.mutate({...draft,social_links:draft.social_links.filter(x=>x.platform.trim()||x.url.trim())});};
  const choose=(next:Tab)=>{setTab(next);setPage(1);};
  const counts={products:data.productsCount,offers:data.offersCount,reviews:data.reviewsCount};

  return <main className="min-h-screen min-w-0 space-y-5 bg-surface p-4 md:p-6 lg:p-8">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div><h1 className="text-2xl font-semibold text-primary-text">My Shop</h1><p className="mt-1 text-sm text-secondary-text">Manage your storefront and its catalog.</p></div>
      <Link href="/statistics" className={btn}><BarChart3 size={18}/> Statistics</Link>
    </div>
    {notice && <div role="status" className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-800">{notice}</div>}
    {error && !draft && <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>}
    <section className={panel+" overflow-hidden"}>
      <div className="relative h-52 overflow-hidden sm:h-72 lg:h-80">
        {cover ? <img src={cover} alt={shop.name+" cover"} className={imageClass}/> :
          <div className="relative flex h-full w-full items-center justify-center overflow-hidden bg-gradient-to-br from-[#40291e] via-[#b95f31] to-[#f5c9a8]">
            <div className="absolute -left-16 top-6 size-64 rounded-full border border-white/20"/>
            <div className="absolute -bottom-24 right-8 size-80 rounded-full border-[40px] border-white/10"/>
            <div className="relative flex flex-col items-center gap-3 text-center text-white"><Store size={40}/><span className="text-2xl font-semibold tracking-widest">SOVIA</span><span className="text-sm opacity-90">{shop.name}</span></div>
          </div>}
        <button type="button" disabled={uploadMutation.isPending} onClick={()=>coverRef.current?.click()}
          className="absolute bottom-4 right-4 inline-flex items-center gap-2 rounded-lg bg-white px-3 py-2 text-sm font-semibold text-slate-800 shadow-sm disabled:opacity-60">
          {uploadMutation.isPending && uploadMutation.variables?.kind==="cover" ? <Loader2 size={17} className="animate-spin"/>:<Camera size={17}/>} Edit Cover
        </button>
        <input type="file" ref={coverRef} accept="image/jpeg,image/png,image/webp" className="hidden" onChange={e=>pick(e,"cover")}/>
      </div>
      <div className="relative flex flex-col gap-4 px-5 pb-5 sm:flex-row sm:items-end">
        <div className="relative -mt-12 w-fit shrink-0 sm:-mt-16">
          <div className="size-24 overflow-hidden rounded-2xl border-4 border-background bg-background shadow-sm sm:size-32"><ShopAvatar shop={shop}/></div>
          <button type="button" aria-label="Change shop photo" disabled={uploadMutation.isPending} onClick={()=>avatarRef.current?.click()}
            className="absolute -bottom-1 -right-1 flex size-9 items-center justify-center rounded-full border-2 border-background bg-primary text-white">
            {uploadMutation.isPending && uploadMutation.variables?.kind==="avatar" ? <Loader2 size={16} className="animate-spin"/>:<Camera size={16}/>}
          </button>
          <input type="file" ref={avatarRef} accept="image/jpeg,image/png,image/webp" className="hidden" onChange={e=>pick(e,"avatar")}/>
        </div>
        <div className="min-w-0 flex-1 mt-2">
          <h2 className="break-words text-2xl font-semibold text-primary-text">{shop.name}</h2>
          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-secondary-text">
            <span>{shop.category}</span><span className="inline-flex items-center gap-1"><Users size={16}/>{data.followersCount} followers</span>
            <span className="inline-flex items-center gap-1"><Star size={15} className="text-primary" fill="currentColor"/>{data.reviewsCount ? Number(shop.rating??0).toFixed(1) : "No ratings"}</span>
          </div>
          {shop.bio && <p className="mt-2 break-words text-sm text-secondary-text">{shop.bio}</p>}
        </div>
        <button type="button" className={primary} onClick={startEdit}><Pencil size={16}/> Edit Profile</button>
      </div>
      <div className="flex gap-6 overflow-x-auto border-t border-border px-5" role="tablist" aria-label="Shop content">
        {(["products","offers","reviews"] as Tab[]).map(t=><button type="button" role="tab" aria-selected={tab===t} key={t} onClick={()=>choose(t)}
          className={"whitespace-nowrap border-b-2 px-1 py-4 text-sm font-semibold capitalize "+(tab===t?"border-primary text-primary":"border-transparent text-secondary-text hover:text-primary")}>{t} <span className="ml-1 rounded-full bg-surface px-2 py-0.5 text-xs">{counts[t]}</span></button>)}
      </div>
    </section>

    <div className="grid min-w-0 items-start gap-5 lg:grid-cols-[290px_minmax(0,1fr)]">
      <aside className="space-y-4">
        <section className={panel+" p-5"}>
          <h3 className="mb-4 font-semibold text-primary-text">Shop Information</h3>
          <div className="space-y-4 text-sm text-secondary-text">
            <div className="flex gap-3"><Users className="shrink-0 text-primary" size={18}/><span><b className="text-primary-text">{data.followersCount}</b> followers</span></div>
            <div className="flex gap-3"><Clock className="shrink-0 text-primary" size={18}/><div><b className="block text-primary-text">Opening hours</b>{shop.opening_hours||"Not set"}</div></div>
            <div className="flex gap-3"><MapPin className="shrink-0 text-primary" size={18}/><div><b className="block text-primary-text">Location</b>{shop.address||"Not set"}</div></div>
          </div>
        </section>
        <section className={panel+" p-5"}>
          <h3 className="mb-4 font-semibold text-primary-text">Shop Details</h3>
          <div className="space-y-4 text-sm text-secondary-text">
            <div className="flex gap-3"><CalendarDays className="shrink-0 text-primary" size={18}/><div><b className="block text-primary-text">Joined at</b>{date(shop.createdAt)}</div></div>
            <div className="flex gap-3"><Globe className="shrink-0 text-primary" size={18}/><div className="min-w-0"><b className="block text-primary-text">Website</b>{safeUrl(shop.website)?<a className="break-all text-primary hover:underline" href={safeUrl(shop.website)} target="_blank" rel="noopener noreferrer">{shop.website}</a>:"Not set"}</div></div>
            <div className="border-t border-border pt-4"><b className="text-primary-text">Follow us</b><div className="mt-2 flex flex-wrap gap-2">
              {socials.filter(x=>safeUrl(x.url)).map((x,i)=><a key={i} href={safeUrl(x.url)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 rounded-md border border-border px-2 py-1 capitalize hover:text-primary">{x.platform}<ExternalLink size={12}/></a>)}
              {!socials.some(x=>safeUrl(x.url))&&<span>No social links yet.</span>}
            </div></div>
          </div>
        </section>
      </aside>
      <section className={panel+" min-w-0 p-4 sm:p-5"}>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-semibold capitalize text-primary-text">{tab}</h3>
          {tab!=="reviews"&&<Link className={btn} href={tab==="products"?"/create-product":"/create-event"}><Plus size={16}/>{tab==="products"?"Add Product":"Create Offer"}</Link>}
        </div>
        {contentQuery.isLoading ? <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">{[1,2,3].map(i=><div key={i} className="h-52 animate-pulse rounded-lg bg-border"/>)}</div> :
          contentQuery.isError ? <div className="py-10 text-center"><p className="text-sm text-secondary-text">{message(contentQuery.error)}</p><button className={btn+" mt-3"} onClick={()=>void contentQuery.refetch()}>Retry</button></div> :
          !contentQuery.data?.items.length ? <Empty tab={tab}/> :
          <div className={tab==="reviews"?"space-y-3":"grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4"}>
            {contentQuery.data.items.map(item=>tab==="reviews"?<ReviewCard key={item.id} item={item as Review}/>:<ProductCard key={item.id} item={item as Product}/>)}
          </div>}
        {(contentQuery.data?.pagination.totalPages??0)>1&&<div className="mt-5 flex items-center justify-center gap-3">
          <button type="button" className={btn} aria-label="Previous page" disabled={page<=1} onClick={()=>setPage(p=>p-1)}><ChevronLeft size={16}/></button>
          <span className="text-sm text-secondary-text">Page {page} of {contentQuery.data?.pagination.totalPages}</span>
          <button type="button" className={btn} aria-label="Next page" disabled={page>=(contentQuery.data?.pagination.totalPages??1)} onClick={()=>setPage(p=>p+1)}><ChevronRight size={16}/></button>
        </div>}
      </section>
    </div>
    {draft&&<div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4" onKeyDown={e=>{if(e.key==="Escape"&&!profileMutation.isPending)setDraft(null);}}>
      <section role="dialog" aria-modal="true" aria-labelledby="edit-title" className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-border bg-background p-5 shadow-xl">
        <div className="mb-5 flex items-center justify-between"><h2 id="edit-title" className="text-lg font-semibold text-primary-text">Edit Shop Profile</h2><button type="button" aria-label="Close" className="p-1 text-secondary-text" disabled={profileMutation.isPending} onClick={()=>setDraft(null)}><X size={22}/></button></div>
        {error&&<div role="alert" className="mb-3 rounded-md bg-red-50 p-3 text-sm text-red-700">{error}</div>}
        <form onSubmit={submit} className="space-y-4">
          {([{key:"name",label:"Shop name"},{key:"address",label:"Location"},{key:"opening_hours",label:"Opening hours"},{key:"website",label:"Website"}] as const).map(({key,label})=><label key={key} className="block space-y-1 text-sm font-medium text-primary-text">{label}<input className={input} value={draft[key]} required={key==="name"} type={key==="website"?"url":"text"} onChange={e=>setDraft(d=>d?{...d,[key]:e.target.value}:d)}/></label>)}
          <label className="block space-y-1 text-sm font-medium text-primary-text">Bio<textarea rows={3} className={input} maxLength={1500} value={draft.bio} onChange={e=>setDraft(d=>d?{...d,bio:e.target.value}:d)}/></label>
          <div className="space-y-2"><div className="flex items-center justify-between"><b className="text-sm text-primary-text">Social links</b><button type="button" className={btn} disabled={draft.social_links.length>=10} onClick={()=>setDraft(d=>d?{...d,social_links:[...d.social_links,{platform:"",url:""}]}:d)}><Plus size={14}/> Add</button></div>
            {draft.social_links.map((link,i)=><div key={i} className="flex gap-2"><input aria-label="Platform" placeholder="Instagram" className={input+" max-w-32"} required value={link.platform} onChange={e=>setDraft(d=>d?{...d,social_links:d.social_links.map((x,j)=>j===i?{...x,platform:e.target.value}:x)}:d)}/><input aria-label="Social URL" type="url" placeholder="https://..." required className={input} value={link.url} onChange={e=>setDraft(d=>d?{...d,social_links:d.social_links.map((x,j)=>j===i?{...x,url:e.target.value}:x)}:d)}/><button type="button" aria-label="Remove social link" onClick={()=>setDraft(d=>d?{...d,social_links:d.social_links.filter((_,j)=>i!==j)}:d)}><X size={18}/></button></div>)}
          </div>
          <div className="flex justify-end gap-2"><button type="button" className={btn} disabled={profileMutation.isPending} onClick={()=>setDraft(null)}>Cancel</button><button type="submit" className={primary} disabled={profileMutation.isPending}>{profileMutation.isPending?"Saving...":"Save Changes"}</button></div>
        </form>
      </section>
    </div>}
  </main>;
}
