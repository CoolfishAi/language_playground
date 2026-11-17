'use client';
import Image from 'next/image';
import {useState} from 'react';
import styles from './ui.module.css';

/** Keep the failed image mounted so the training page can retry the original resource. */
export function PictureOptionImage({src,label}:{src:string;label:string}):React.JSX.Element {
 const [failed,setFailed]=useState(false);
 return <span className={styles.pictureMedia} data-failed={failed || undefined}>
  <Image unoptimized src={src} alt={label} width={400} height={300} onError={()=>setFailed(true)} onLoad={()=>setFailed(false)}/>
  {failed && <span className={styles.pictureFallback} aria-hidden="true"><strong>图片暂时没显示</strong><span>图片加载后再作答</span></span>}
 </span>;
}
