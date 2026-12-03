# mia.ws
![The home page: a rocket launch over the sea at night, drawn in chalk](site/og.png)

The pictures are drawn by code, stroke by stroke, in a different set of colours every day.

`server.js` serves everything in `site/`. At 5am it also starts `draw/`, which draws the day's pictures with [@napi-rs/canvas](https://github.com/Brooooooklyn/canvas) and saves them in `/day`.

Every picture is one AVIF with a gain map for HDR support.

Deployed with [Poseidon](https://gh.mia.ws/poseidon-core) with the help of [Phoenix](https://gh.mia.ws/phoenix-core).
