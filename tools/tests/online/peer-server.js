/* local PeerJS server for two-browsers.test.js */
const express=require("express"),{ExpressPeerServer}=require("peer");const app=express();const s=app.listen(9000,"127.0.0.1");app.use("/",ExpressPeerServer(s,{path:"/"}));

