// Only the four published demo sites, using a new anonymous room and fake key.
const origins={
  "desk": "https://oneseat-poshith.vercel.app",
  "north": "https://oneseat-north-poshith.vercel.app",
  "central": "https://oneseat-central-poshith.vercel.app",
  "south": "https://oneseat-south-poshith.vercel.app"
};
for(const [id,url] of Object.entries(origins))process.env['ONESEAT_'+id.toUpperCase()]=url;
if(process.argv.includes('--official'))await import('../test/conformance.mjs');
else {process.argv.push('--deployed');await import('../test/browser.mjs')}
