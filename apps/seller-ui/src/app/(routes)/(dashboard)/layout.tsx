"use client";
import React, {useState,useEffect} from "react";
import {usePathname,useRouter} from "next/navigation";
import SidebarBarWrapper from "@/shared/components/sidebar/SidebarBarWrapper";
import Header from "@/shared/components/header/Header";
import {useSeller} from "@/hooks/useSeller";
export default function DashboardLayout({children}:{children:React.ReactNode}){
 const [open,setOpen]=useState(false); const pathname=usePathname(); const router=useRouter();
 const {seller,isLoading,isError}=useSeller();
 useEffect(()=>setOpen(false),[pathname]);
 useEffect(()=>{if(!isLoading&&(isError||!seller))router.replace("/login");},[isLoading,isError,seller,router]);
 if(isLoading)return <div className="grid min-h-screen place-items-center bg-surface"><div role="status" aria-label="Loading dashboard" className="size-9 animate-spin rounded-full border-2 border-border border-t-primary"/></div>;
 if(isError||!seller)return null;
 return <div className="min-h-screen bg-surface text-primary-text">
 {open&&<button aria-label="Close menu" onClick={()=>setOpen(false)} className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm lg:hidden"/>}
 <aside className={`fixed inset-y-0 left-0 z-50 w-64 transition-transform duration-300 lg:translate-x-0 ${open?"translate-x-0":"-translate-x-full"}`}><SidebarBarWrapper onClose={()=>setOpen(false)}/></aside>
 <div className="flex min-h-screen min-w-0 flex-col lg:ml-64"><Header onMenuClick={()=>setOpen(true)} seller={seller}/><main className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8"><div className="mx-auto w-full max-w-[1600px]">{children}</div></main></div></div>;
}
