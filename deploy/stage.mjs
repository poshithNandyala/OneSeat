import fs from 'node:fs/promises';
const ledger=process.env.ONESEAT_BACKEND||'https://oneseat-desk-oe23.onrender.com';
if(!/^https:\/\/[a-z0-9-]+\.onrender\.com$/.test(ledger))throw Error('Use the exact HTTPS origin of the event service.');
const origins={
  "desk": "https://oneseat-poshith.vercel.app",
  "north": "https://oneseat-north-poshith.vercel.app",
  "central": "https://oneseat-central-poshith.vercel.app",
  "south": "https://oneseat-south-poshith.vercel.app"
};
for(const [id,v] of Object.entries(origins))process.env['ONESEAT_'+id.toUpperCase()]||=v;
process.env.ONESEAT_STAGE='yes';
await import('../build.mjs');
const {sites}=await import('../config.mjs');
for(const site of Object.values(sites)){
  const dir='test-output/production/'+site.id+'/';
  await fs.mkdir(dir+'api',{recursive:true});
  await fs.cp('test-output/stage/'+site.id,dir+'public',{recursive:true});
  await fs.copyFile('service/demo.mjs',dir+'guided.mjs');
  await fs.copyFile('deploy/router.js',dir+'api/guided.js');
  await fs.writeFile(dir+'package.json',JSON.stringify({type:'module',private:true,engines:{node:'24.x'}}));
  const config={
    framework:null,outputDirectory:'public',
    headers:[{source:'/(.*)',headers:[
      {key:'Referrer-Policy',value:'no-referrer'},
      {key:'X-Content-Type-Options',value:'nosniff'},
      {key:'Content-Security-Policy',value:"frame-ancestors 'self' "+(site.id==='desk'?'':sites.desk.origin)+"; object-src 'none'; base-uri 'none'"}
    ]},{source:'/(.*[.].*)',headers:[{key:'Access-Control-Allow-Origin',value:'*'}]}],
    rewrites:[{source:'/demo/v1/chat/completions',destination:'/api/guided'}]
  };
  if(site.id==='desk'){
    config.rewrites.push({source:'/health',destination:ledger+'/health'},{source:'/v1/:path*',destination:ledger+'/v1/:path*'});
  }
  await fs.writeFile(dir+'vercel.json',JSON.stringify(config,null,2));
  console.log(dir,site.origin);
}
