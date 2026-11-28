'use client';
import {useEffect,useState} from 'react';
export default function Avatar({name,src,className='avatar',color}:{name:string;src?:string;className?:string;color?:string}){const [failed,setFailed]=useState(false);useEffect(()=>setFailed(false),[src]);return <span className={className} style={color?{background:color}:undefined}>{src&&!failed?<img src={src} alt={`${name} profile photo`} loading="lazy" referrerPolicy="no-referrer" onError={()=>setFailed(true)}/>:name.slice(0,1).toUpperCase()}</span>}
