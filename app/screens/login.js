/* THE TICKET WINDOW: an account is a season ticket, a guest gets a day ticket. Nobody needs an account to play.
   One ticket with eight faces: login, register, recover, code (shown once, after a new account or a new password), in (already logged in),
   going (logging out would lose something, so we say what), password (a new one) and erase (deletes the account, and asks for the password first). core/account.js does the work. */
export default function login(el, game) {
  const { state, art, api, account } = game, save = !!game.note?.save; let here = true, to = { demo: "the demo", home: "the books", pitch: "your own book", innings: "your innings", leaders: "the leaderboard", "/results/": "the results" }[game.wanted];      // save: a guest has just finished a book and wants to keep it
  const user = (label = "Email or username", kind = "text") => `<label>${label}<input class="box" name="username" type="${kind}" autocomplete="username" autocapitalize="none" spellcheck="false" maxlength="200" required></label>`;
  const pass = (label, kind, name = "password") => `<label>${label}<input class="box" name="${name}" type="password" autocomplete="${kind}" maxlength="200" required></label>`;
  const key = `<label>Recovery code<input class="box" name="code" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="40" required></label>`;
  const link = (to, words) => `<button type="button" class="link" data-face="${to}">${words}</button>`;
  const go = (words, more = "") => `<p class="wrong" role="alert"></p><div class="go"><button type="submit" class="btn red">${words}</button>${more}</div>`;
  const day = () => ({ first: !save, title: "Day ticket", text: "No account, no password. One tap and you play.", button: `<button type="button" class="btn${save ? "" : " red"}" data-guest>Continue as guest</button>` });      // a guest's door comes first: most people only want to have a look
  const bring = `<label class="bring" hidden><input type="checkbox" name="bring" checked><span>Move what I played here into my account</span></label>`;
  const FACES = {
    login: () => ({ big: to ? "Take your seat." : "Your seat is saved.", say: to ? `Play as a guest, or log in to keep your score on every device. Then you go straight to ${to}.` : "Log in, and carry on from the same page and the same score on any device.", kind: "Log in", stub: day(),
      body: `<form data-send="login">${user()}${pass("Password", "current-password")}${save ? bring : ""}${go("Log in", link("register", "New here? Sign up"))}</form>${link("recover", "Forgot your password?")}` }),
    register: () => ({ big: save ? "Keep this innings." : "Take your seat.", say: "Sign up with your email and a password. Your name from the toss and your runs then show on the leaderboard, never your email.", kind: "New account", stub: day(),
      body: `<form data-send="register">${user("Email", "email")}${pass("Password, 8 characters or more", "new-password")}${bring}${go("Sign up", link("login", "Log in instead"))}</form>` }),
    recover: () => ({ big: "Lost your ticket?", say: "Your recovery code lets you choose a new password.", kind: "New password", stub: day(),
      body: `<form data-send="recover">${user()}${key}${pass("New password, 8 characters or more", "new-password")}${go("Save my new password", link("login", "Back"))}</form>` }),
    code: r => ({ big: "Keep this code.", say: "It is the only way back in if you forget your password.", kind: "Your code",
      body: `<p class="soft">Your recovery code</p><output class="code">${art.esc(r.code)}</output><p class="soft">Write it down now. We show it only once.</p><div class="go"><button type="button" class="btn red" data-kept>I have saved it</button><button type="button" class="btn" data-copy aria-live="polite">Copy the code</button></div>` }),
    in: () => ({ big: "You're in.", say: account.saved() ? "Your page and your score are saved to your account." : "Your last pages will be saved when we reach the server.", kind: "Logged in",
      body: `<p class="soft">This ticket belongs to</p><p class="owner${api.user.length > 13 ? " long" : ""}">${art.esc(api.user)}</p><p class="wrong" role="alert"></p><div class="go"><button type="button" class="btn red" data-home>Go to the shelf</button><button type="button" class="btn" data-innings>My innings</button></div><div class="go">${link("password", "Change password")}${link("erase", "Delete account")}</div>`,
      stub: { title: "Leaving?", text: "Log out if others use this device.", button: `<button type="button" class="btn" data-out>Log out</button>` } }),
    password: () => ({ big: "A new password.", say: "Every other device will be logged out. Your recovery code stays the same.", kind: "Account",
      body: `<form data-send="password">${pass("Your password now", "current-password")}${pass("New password, 8 characters or more", "new-password", "new")}${go("Save my new password", link("in", "Back"))}</form>` }),
    erase: () => ({ big: "Delete your account?", say: "You can't undo this.", kind: "Account",
      body: `<p>Your innings, your settings and the books you added will be deleted from our server and from this device.</p><form data-send="erase">${pass("Your password", "current-password")}<p class="wrong" role="alert"></p><div class="go"><button type="button" class="btn red" data-face="in">Keep my account</button><button type="submit" class="btn">Delete it</button></div></form>` }),
    going: r => ({ big: "Before you go.", say: "Logging out clears your things from this device.", kind: "Log out",
      body: `<p>${lost(r)}</p><p class="wrong" role="alert"></p><div class="go"><button type="button" class="btn red" data-home>Stay logged in</button><button type="button" class="btn" data-sure>Log out anyway</button></div>` }),
  };
  /* what is not in the account, in one or two sentences */
  const lost = r => [r.pages && "Your last pages have not reached your account yet.", r.books && `${r.books === 1 ? "A book" : `${r.books} books`} you added ${r.books === 1 ? "is" : "are"} only on this device, and will be deleted.`,
    r.guesses && `So will ${r.guesses === 1 ? "your guess" : "your guesses"} about what happens next.`].filter(Boolean).join(" ").replace(/^So will (.*)\.$/, (_, g) => `${g[0].toUpperCase()}${g.slice(1)} will be deleted.`);
  el.innerHTML = `<div class="login"><style>
    .login { display: flex; flex-direction: column; } .login p { margin: 0; } .login .soft { color: var(--ink-soft); }
    .login header { flex: none; display: flex; align-items: center; justify-content: space-between; height: 72px; padding: 0 var(--side); border-bottom: 1px solid var(--quiet); }
    .login .link { font-size: 16px; justify-self: start; }
    .login main { flex: 1; display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 30px 72px; padding: 24px var(--side); }
    .login .say { flex: 1 1 480px; min-width: 0; display: grid; gap: 22px; } .login .say p { font-size: 21px; max-width: 26em; } .login h1:focus { outline: none; }
    .login .stand { flex: 0 0 540px; min-width: 0; background: var(--ball); border-radius: 8px; padding: min(40px, 4vh) 34px; }
    /* the bites out of the four corners */
    .login .ticket { --n: 15px; --bite: #0000 var(--n), var(--face) calc(var(--n) + .6px); --half: calc(50% + 1px) calc(50% + 1px) no-repeat;
      background: radial-gradient(circle at 0 0, var(--bite)) 0 0/var(--half), radial-gradient(circle at 100% 0, var(--bite)) 100% 0/var(--half), radial-gradient(circle at 0 100%, var(--bite)) 0 100%/var(--half), radial-gradient(circle at 100% 100%, var(--bite)) 100% 100%/var(--half); }
    .login .top, .login .stub { padding: min(30px, 3.2vh) 34px; } .login .top, .login form { display: grid; gap: min(18px, 2vh); }
    .login h2 { margin: 0; font: 500 38px/1 var(--title); letter-spacing: -.03em; } .login .stub h2 { font-size: 26px; letter-spacing: -.03em; }
    .login .kind { display: flex; justify-content: space-between; align-items: baseline; gap: 16px; } .login .kind span { min-width: 0; overflow-wrap: anywhere; text-align: right; }
    .login label { display: grid; gap: 6px; font-weight: 600; font-size: 16px; }
    .login .bring { display: flex; align-items: center; gap: 12px; min-height: 44px; font-weight: 400; } .login .bring input { flex: none; width: 22px; height: 22px; margin: 0; accent-color: var(--green); }
    .login .go { display: flex; flex-wrap: wrap; align-items: center; gap: 12px 22px; } .login .btn { flex: none; white-space: nowrap; }
    .login .wrong { color: var(--ball); font-weight: 600; font-size: 16px; } .login .wrong:empty { display: none; }
    .login .code { display: block; color: var(--ball); font: 600 32px/1.2 var(--ui); letter-spacing: 0; font-variant-numeric: tabular-nums; user-select: all; white-space: nowrap; }
    .login .owner { font: 500 44px/1.15 var(--title); letter-spacing: -.03em; overflow-wrap: anywhere; } .login .owner.long { font-size: 33px; }
    .login .tear { position: relative; height: 0; margin: 0 22px; border-top: 3px dotted var(--ink); }
    .login .tear::before, .login .tear::after { content: ""; position: absolute; top: -16px; width: 28px; height: 28px; border-radius: 50%; background: var(--ball); } .login .tear::before { left: -36px; } .login .tear::after { right: -36px; }
    .login .stub { display: flex; align-items: center; justify-content: space-between; gap: 18px; } .login .stub p { margin-top: 6px; }
    @media (max-height: 760px) and (min-width: 761px) { .login header { height: 52px; } .login main { padding-top: 12px; padding-bottom: 12px; } .login .stand { padding: 14px 30px; } .login .top, .login .stub { padding: 14px 30px; } .login .stub { padding-block: 10px; } .login .top, .login form { gap: 9px; } .login label { gap: 4px; font-size: 15px; } .login h2 { font-size: 30px; } .login .say p { font-size: 19px; } .login .box { min-height: 46px; } .login .btn { min-height: 46px; } .login .btn.red { min-height: 50px; } }
    @media (max-width: 760px) { .login header { height: 60px; } .login main { padding: 22px 20px 0; gap: 22px; align-content: flex-start; } .login .say { flex-basis: 100%; gap: 12px; } .login .say p { font-size: 17px; } .login .stand { flex: 1 1 100%; margin: 0 -20px; border-radius: 0; padding: 22px 20px 92px; align-self: stretch; }
      .login .top, .login .stub { padding: 22px 20px; } .login h2 { font-size: 30px; white-space: nowrap; } .login .kind span { font-size: 14px; } .login .stub { flex-wrap: wrap; } .login .stub .btn, .login .go .btn:has(+ .btn), .login .go .btn + .btn { flex: 1 1 100%; } .login .owner.long { font-size: 7vw; } .login .code { font-size: min(32px, 6.6vw); } }
  </style><header></header>
    <main><div class="say"><h1 class="big" tabindex="-1"></h1><p class="soft"></p></div><div class="stand"><div class="ticket"></div></div></main></div>`;
  const $ = s => el.querySelector(s); let code = "", now = "";

  function show(face, r) {
    const f = FACES[face](r), typed = $("[name=username]")?.value || ""; code = r?.code || "";
    $("h1").textContent = r?.big || f.big; $(".say p").textContent = r?.say || f.say; now = face;
    if (face === "in" && !r?.say && !account.saved()) { const p = $(".say p"), tell = () => { if (!here || !p.isConnected) return; p.textContent = FACES.in().say; if (!account.saved()) setTimeout(tell, 500); }; account.sync().then(tell); }      // the last page is usually still on its way
    const top = `<div class="top"><div class="kind"><h2>Season ticket</h2><span class="soft">${f.kind}</span></div>${f.body}</div>`, tear = `<div class="tear"></div>`, stub = f.stub && `<div class="stub"><div><h2>${f.stub.title}</h2><p class="soft">${f.stub.text}</p></div>${f.stub.button}</div>`;
    $(".ticket").innerHTML = !stub ? top : f.stub.first ? stub + tear + top : top + tear + stub;
    if ($("[name=username]")) $("[name=username]").value = typed;      // they don't type it again on the next face
    if ($(".bring")) account.guestHas().then(has => { if ($(".bring")) $(".bring").hidden = !has; });
  }
  const wrong = text => { if ($(".wrong")) $(".wrong").textContent = text; };
  /* one call to the account server, with its button asleep until the answer is here */
  async function ask(what, call, button, then) {
    if (button.disabled) return; button.disabled = true; wrong("");
    try { const r = await call(); if (here) then(r); }
    catch (e) { if (here) { button.disabled = false; wrong(e.status ? e.message : `We can't reach the server. ${api.user ? "Try again in a moment." : "You can still play as guest."}`); } }
  }
  /* a guest carries on with the book they were reading. A new guest picks a book from the shelf */
  async function guest() { game.enter(carryOn); }
  async function carryOn() {
    if (!game.inn || game.inn.done || game.inn.closed) return game.go("home");
    try { await game.open(state.current); if (here) game.go("crease", { instead: true }); } catch { if (here) game.go("home"); }
  }

  const next = () => game.enter(() => game.go(save ? "innings" : "home", { instead: true }));      // what they came to save is a ticket on their wall now

  el.onsubmit = e => {
    e.preventDefault(); const f = e.target, what = f.dataset.send;
    const { bring, ...data } = Object.fromEntries(new FormData(f)), button = f.querySelector("[type=submit]"), done = (face, words) => () => { show(face, words); $("h1").focus(); };
    if (what === "password") return ask(what, () => account.newPassword(data), button, done("in", { say: "Your new password is saved. Your recovery code stays the same." }));
    if (what === "erase") return ask(what, () => account.erase(data.password), button, () => { game.letIn(false); done("login", { big: "Account deleted.", say: "You can still play as guest." })(); });
    ask(what, () => account.enter(what, data, !!bring), button, r => { if (!r.code) return next(); show("code", r); $("h1").focus(); });
  };
  el.onclick = async e => {
    const b = e.target.closest("button"); if (!b) return;
    if (b.dataset.face) { show(b.dataset.face); const name = $("[name=username]"); (name && !name.value ? name : $(".ticket [name=code], .ticket [name=password]") || $("h1")).focus(); }
    if ("home" in b.dataset) game.go("home");
    if ("kept" in b.dataset) next();
    if ("innings" in b.dataset) game.go("innings");
    if ("guest" in b.dataset) guest();
    if ("out" in b.dataset) ask("logout", async () => { const r = await account.atRisk(); if (r.pages || r.books || r.guesses) return r; await account.leave(); }, b, r => { if (!r) game.letIn(false); show(r ? "going" : "login", r); $("h1").focus(); });
    if ("sure" in b.dataset) ask("logout", account.leave, b, () => { game.letIn(false); show("login"); $("h1").focus(); });
    if ("copy" in b.dataset) { try { await navigator.clipboard.writeText(code); b.textContent = "Copied"; } catch { b.textContent = "Please write it down"; } }
  };
  show(api.user ? "in" : save ? "register" : "login");
  if (!api.user && matchMedia("(pointer: fine)").matches) $("[name=username]").focus();      // on a phone this would open the keyboard over the ticket
  return () => { here = false; el.onsubmit = el.onclick = null; };
}
