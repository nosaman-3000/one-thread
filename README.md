# ONE THREAD
![ONE THREAD on a wide screen: the valley and its five places](docs/wide.jpg)

One valley and five places about how money moves on Ethereum, drawn live from its real data. By [Noam Sa-Man](https://nosaman.com) (NOSAMAN), for ETHChiangmai, 26 and 27 December 2026.

**See it live: https://tech.nosaman.com/ethcnx/**

You put a coin in an old toy and follow it: into the mouth of a snake, over its whole body to the tail, up to the sun, down to the river, and as a lantern into a loom, where every stitch is one real payment.

![The same places on a phone](docs/phone.jpg)

## Run it
`node serve.mjs`, then open http://localhost:5206. There is nothing to install and nothing to build. It needs WebGL 2.

| Address | What it does |
|---|---|
| `/` | the sleeping valley. Put in a coin, and the walk goes by itself |
| `/#home` `#pay` `#ride` `#burn` `#join` `#find` | the whole valley, or one place. `#ride/2` is one of its distances |
| `/?room=1` | the large screen: plays by itself |
| `/?room=1&qr=https://…` | the same, with that address as the QR code. Online, the page uses its own address |
| `/?live=0` | the recorded hour, no network |
| `/?still` | awake from the start, without the coin |
| `/?ui=0` | the picture alone |
| `/?fps` | speed on this machine |

To put it online, copy the folder to any web host. It works in any subfolder, over https. The host needs nothing but plain files.

## The five places, in the order a payment meets them
- **PAY** the valley is an old mechanical toy. It sleeps until a coin drops
- **RIDE** five networks as the five necks of a naga. The heads eat payments, your coin among them, every scale is a block, and the four fast networks hand theirs to Ethereum where the necks meet
- **BURN** a sun of gold leaf, made of the fees that are destroyed
- **JOIN** all the money of 26 minutes as rivers, by what it did, and the 40 biggest payments against all the others
- **FIND** a loom weaves everything into one cloth: one stitch for each transaction, a new row every 12 seconds. Your payment glows among the others. Closer in, the threads hang loose and the small ones fall off

The coin connects them, like the parts of an old machine: from the slot to the head of the naga, over its whole body to the tail, up to the sun, down to the river, up again as a lantern, and into the loom.

## What is live and what is not
- **Live:** Ethereum blocks and waiting transactions (publicnode.com), blocks and prices of Base, Optimism, Arbitrum and Unichain, burned ether (ultrasound.money).
- **Recorded:** one real hour, 26 December 2026. It plays when the connection breaks, and the screen says so.
- **Recorded for JOIN:** 130 blocks in a row, 26 December 2026 (`data/money.json`). The 41 houses are the 41 busiest wallets in it.
- **Our reading:** what a transaction was for, from the marks it left. The chain does not say who sends, or why.
- **Stand-in:** no money moves. The coin in PAY is a toy. When the head of Ethereum eats it, with its next real block, the coin takes the place of one real payment in it, and the walk says so. The coin keeps the amount you chose, and its fee is worked out from the real price in that block.
- No full wallet addresses are printed. Your choices stay in your browser.

## How it is made
- `data/record*.mjs` read the recorded hour from public nodes. In this order: `record.mjs` (its parts, then `join`), `record-deep.mjs blocks`, `record-moves.mjs`, `record-hands.mjs`, `record-money.mjs`
- `chain.js` talks to the networks. Three states: live, slower, recorded.
- `app.js` the page and the walk between places · `land.js` the landscape, from `ground.js` `hill.js` `village.js` `cloth.js` `naga.js` `sun.js` `sky.js`
- `worlds/` one file per work, plus the cover · `trip.js` the walk with the coin · `machine.js` `coin.js` the coin slot, the wheels and the coin
- `frame.js` and `skin.js` the panels · `about.js` · `room.js` the large screen · `sound.js` and `sounds/` the music and the small sounds, generated for this work with ElevenLabs · `qr.js`

## What existed before
The ideas, AI sketches and data research were made before and beside the event. The code and the pictures were made during it, with Claude writing code under the artist's direction. It uses three.js (MIT licence, in `vendor/`). On a large screen that nobody touches, the browser only plays sound when it's allowed to: start Chrome with `--autoplay-policy=no-user-gesture-required`.

The two typefaces, Anton and Archivo, load from Google Fonts.

© 2026 Noam Sa-Man. three.js keeps its own MIT licence (`vendor/three-LICENSE.txt`).
