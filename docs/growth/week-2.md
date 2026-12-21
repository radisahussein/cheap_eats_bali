# Week 2: Home test on, QR stickers

Focus: both site tests start; QR at 10 warungs.

## To do this week (captain)
- Set `EXPERIMENT_HOME_VIEW=on` and `EXPERIMENT_SHARE_BUTTON=on` on Vercel and redeploy; put up QR stickers at 10 warungs, each owner's OK first. The QR address is that warung's page plus `?utm_source=qr`.
- Film the 3 videos, post the area list, send the WhatsApp text.

## Videos (15–25 seconds each, vertical, phone camera, no voice needed; text on screen)

Replace the place, price and area with a real one from the site. End each video with the on-screen line
"Cari tempatnya di <site address>" and put the link `?utm_source=video` in the bio.

1. **Hook:** "Nasi campur di bawah Rp 20.000". Shot: the plate on the table, then the price tag or the menu board. Text: the dish and price.
   Close on the Directions button on the place's page.
2. **Hook:** "Satu warung, satu piring, berapa harganya?" Shot: order, pay, show the receipt. Text: total in Rupiah.
3. **Hook:** "Tunjukkan ke temanmu yang baru ke Bali". Shot: scroll the area page on the phone, tap a place, tap
   Directions. Text: the area name.

Caption (Indonesian): Warung langganan, bukan tempat turis. Cek peta dan tambah warung langgananmu. #makanmurahbali #warungbali #kulinerbali

Caption (English): Cheap eats in Bali, mapped by people who actually eat there. Add your favourite warung.

## Area list post for Bali groups (Friday)

> **Warung murah di {area} yang layak dicoba** 🍛
> 1. {Nama warung}: {menu}, Rp {harga}
> 2. {Nama warung}: {menu}, Rp {harga}
> 3. {Nama warung}: {menu}, Rp {harga}
> Peta lengkap dan harga terbaru: {site address}/areas/{area-slug}?utm_source=group
> Punya warung langganan? Tambahkan di situs, gratis.

Follow each group's rules; skip groups that ban links and post the list as text.

## WhatsApp text (to 10 people)

> Halo! Aku bikin peta warung murah di Bali, isinya tempat yang aku sendiri makan. Coba buka dan tambahkan
> warung langgananmu ya: {site address}?utm_source=share

## Readout

Paste the output of `bun scripts/growth-readout.ts growth-weeks.json` here, then:

- Video numbers (views, saves, link taps): _from the captain_
- Best channel this week: _from PostHog `utm_source` split_
- Change for next week: _one line_
