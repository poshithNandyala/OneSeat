export const glyphs={
 repairs:'M14 6a6 6 0 0 0 1 6L5 22l-3-3L12 9a6 6 0 0 1 7-7l-4 4 3 3 4-4a6 6 0 0 1-8 7',
 equipment:'M2 6h5l2-3h6l2 3h5v14H2zM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
 workshops:'M3 5h18v16H3zM3 10h18M7 3v5m10-5v5M7 14h2m4 0h2m-8 3h2',
 poster:'M6 8V3h12v5m-12 9H2V8h20v9h-4M6 13h12v8H6zM18 11h.1'
};
export const symbol=(key,size=22)=>'<svg aria-hidden="true" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="'+glyphs[key]+'"/></svg>';
export const context={
 repairs:{title:'Find a repair time.',unit:'Repair shops',question:'Which repair time works for everyone?',cue:'Take the 09:00 repair, then see if a voluntary switch can make room for Noor.',scenario:'Asha can bring her bike in all day. Noor can only finish a repair before work. Ravi can stop by at 11. Which three appointments fit?'},
 equipment:{title:'Share a camera pool.',unit:'Camera loans',question:'Compare the available camera loans.',cue:'Try Studio C first. Asha can use another camera, but Noor needs 4K.',scenario:'Noor needs 4K, Ravi needs three hours, and Asha can use any camera. Check the studios to see which loans meet all three briefs.'},
 workshops:{title:'Match workshop seats.',unit:'Workshop sessions',question:'Which workshops can we attend?',cue:'Try Lab B first. Asha can move to an advanced lab so Noor can take the beginner seat.',scenario:'Three makers have different experience levels and schedules. See whether everyone can attend without taking a seat they cannot use.'},
 poster:{title:'Find a print slot.',unit:'Print shops',question:'Can I make my 5 pm session?',cue:'Compare three sites for your poster. Only you can approve a hold.',scenario:'Three students need posters before a talk. If Asha arrives five minutes later, Noor can use the only shop she can reach.'}
};
