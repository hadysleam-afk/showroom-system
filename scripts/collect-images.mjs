const queries = ['car','sedan car','suv car','hatchback car','pickup truck car','luxury car','car interior dashboard','mercedes benz car','bmw car','toyota car','hyundai car','kia car','nissan car','car showroom','sports car','car exterior side view','black car','white car','car front view','car wheel'];
const out = new Map();
for (const q of queries) {
  for (const page of [1,2]) {
    const url = `https://unsplash.com/napi/search/photos?query=${encodeURIComponent(q)}&per_page=30&page=${page}`;
    try {
      const r = await fetch(url, { headers: { Accept: 'application/json' } });
      if (!r.ok) { console.error('fail', q, page, r.status); continue; }
      const j = await r.json();
      for (const p of j.results || []) {
        const id = p.id;
        if (!id || out.has(id)) continue;
        out.set(id, {
          id,
          alt: (p.alt_description || p.description || q).slice(0, 120),
          author: p.user?.name || 'Unsplash',
          query: q,
          width: p.width, height: p.height, raw: (p.urls?.raw || '').split('?')[0],
        });
      }
    } catch (e) { console.error('err', q, page, e.message); }
  }
  await new Promise(r => setTimeout(r, 200));
}
const arr = [...out.values()];
console.log('total', arr.length);
const fs = await import('node:fs');
fs.writeFileSync('/workspace/showroom/apps/api/prisma/unsplash-images.json', JSON.stringify(arr, null, 1));
