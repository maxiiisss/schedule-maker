"use client"

import { SESSION_COOKIE } from "@/lib/account/session"
import {
  ACCOUNT_LINK_STORAGE_KEY,
  SCHEDULE_STORAGE_KEY,
  SESSION_ONLY_STORAGE_KEY,
  START_SEEN_STORAGE_KEY,
} from "@/lib/schedule/storage-keys"

/** Search engines must keep seeing the app at "/", not a sign-in page. */
const CRAWLERS = /bot|crawl|spider|lighthouse|google-|googleother/i

// Goes to /login on the first visit, when there is nothing here yet, and when a session that was
// not meant to be kept has ended. Runs before anything is painted, so the app does not flash.
const SCRIPT = `(function(){try{
var s=localStorage,k=${JSON.stringify([START_SEEN_STORAGE_KEY, SCHEDULE_STORAGE_KEY, SESSION_ONLY_STORAGE_KEY, ACCOUNT_LINK_STORAGE_KEY])};
if(${SESSION_COOKIE}.test(document.cookie)||${CRAWLERS}.test(navigator.userAgent))return;
var fresh=!s.getItem(k[0])&&(s.getItem(k[1])||"[]")==="[]",ended=s.getItem(k[2])&&s.getItem(k[3]);
if(!fresh&&!ended)return;
s.setItem(k[0],"1");document.documentElement.style.visibility="hidden";location.replace("/login")
}catch(e){}})()`

export function StartGate() {
  return (
    <script
      // Only runs from the server's HTML. Reached from another page of the app, it is inert.
      type={typeof window === "undefined" ? "text/javascript" : "text/plain"}
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: SCRIPT }}
    />
  )
}
