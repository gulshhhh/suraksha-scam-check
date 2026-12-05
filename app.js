/* ============================================================
   Suraksha — on-device scam warning-sign checker.
   No network calls, no accounts, no data collected.
   ============================================================ */

(function () {
  'use strict';

  /* ---------- Warning signs searched for in typed text ---------- */
  var TEXT_FLAGS = [
    {
      id: 'otp', weight: 5,
      title: 'Asks for an OTP, PIN or password',
      detail: 'No real bank or company ever asks for these. This is the clearest scam sign.',
      pattern: /\b(otp|one[\s-]?time password|pin|cvv|card (number|details)|password|net banking|internet banking)\b/i
    },
    {
      id: 'threat', weight: 5,
      title: 'Threatens arrest or legal action',
      detail: 'Scammers use fear of police to make you act without thinking. Real police do not threaten you or demand money over a call.',
      pattern: /\b(arrest|digital arrest|cbi|police|crime branch|enforcement directorate|ed\b|court|legal action|case registered|fir\b|warrant|jail|convict|suspend(ed)?|blocked|money laundering|terror)\b/i
    },
    {
      id: 'secrecy', weight: 4,
      title: 'Asks you to keep it secret',
      detail: 'Secrecy is a huge red flag. Scammers know that if you tell someone, the trick fails.',
      pattern: /\b(do not tell|don'?t tell|keep (this |it )?(secret|confidential)|secret|confidential|don'?t hang up|stay on the (line|call)|not tell anyone|no one else|hide this)\b/i
    },
    {
      id: 'money', weight: 4,
      title: 'Asks for money or payment',
      detail: 'Being asked to pay, transfer, or "invest" to fix a problem is how the money is taken.',
      pattern: /\b(transfer|send money|pay|payment|deposit|gift card|crypto|bitcoin|upi|fee|penalty|fine|processing charge|release|invest|investment)\b/i
    },
    {
      id: 'relative', weight: 4,
      title: 'Claims to be a relative in trouble',
      detail: 'AI can now copy a person\'s voice. Hang up and call that person back on their own number.',
      pattern: /\b(mom|mother|dad|father|son|daughter|brother|sister|friend|relative)\b[\s\S]*\b(accident|hospital|emergency|need money|send money|transfer|urgent)\b/i
    },
    {
      id: 'urgency', weight: 3,
      title: 'Creates urgency',
      detail: 'A real company will give you time. "Act now or else" is designed to stop you checking with family.',
      pattern: /\b(urgent|urgently|immediately|right now|within \d+\s*(minutes?|hours?|mins?|hrs?)|in \d+\s*(minutes?|hours?)|today only|last chance|expire[sd]?|deadline|act fast|hurry|time is (running out|up))\b/i
    },
    {
      id: 'authority', weight: 3,
      title: 'Pretends to be a bank or government',
      detail: 'Banks and government departments do not call to "verify KYC" or ask for documents over a call or link.',
      pattern: /\b(kyc|account (will be|is) (blocked|suspended|closed)|verify (your )?account|update (your )?kyc|aadhaar|pan card|rbi|reserve bank|income tax|customs)\b/i
    },
    {
      id: 'lure', weight: 3,
      title: 'Too-good-to-be-true offer',
      detail: 'Big rewards for little work, or guaranteed high returns, are bait to make you pay a "fee" first.',
      pattern: /\b(lottery|prize|won|winner|reward|cashback|job offer|work from home|part[\s-]?time job|salary|earn rs|earn ₹|high returns|guaranteed returns|double your money|free gift)\b/i
    },
    {
      id: 'courier', weight: 3,
      title: 'Courier or parcel problem',
      detail: 'A "stuck parcel" story is used to ask for a small "duty" payment and steal card details.',
      pattern: /\b(parcel|courier|package|customs duty|pending parcel|wrong address|undelivered|stuck (delivery|shipment))\b/i
    },
    {
      id: 'link', weight: 2,
      title: 'Contains a link or web address',
      detail: 'Fake websites look real. Do not tap it — open the company\'s official app or website yourself.',
      pattern: /(https?:\/\/|www\.|\.com\b|\.in\b|click here|bit\.ly|tinyurl|tiny\.cc|wa\.me)/i
    }
  ];

  /* ---------- Tiny on-device text model (Naive Bayes) ----------
     Trained in the browser on a small set of example messages. It adds a
     likelihood estimate; the warning-sign rules above explain *why*.
     Nothing is downloaded or sent anywhere.                        */
  var TRAIN = {
    scam: [
      'your account will be blocked share otp verify kyc immediately',
      'cbi case registered stay on the line do not tell anyone digital arrest',
      'transfer money to avoid arrest police',
      'you have won lottery click here to claim prize',
      'your parcel is stuck pay customs duty fee now',
      'otp pin password card details needed for verification',
      'work from home job salary earn money pay registration fee',
      'high returns guaranteed investment double your money',
      'your aadhaar kyc update urgent otherwise account suspended',
      'mom accident hospital send money urgently',
      'do not hang up stay on the line keep this secret',
      'rbi has blocked your account pay penalty to release',
      'gift card payment needed to clear dues',
      'income tax department legal action warrant arrest call now',
      'bank account closed verify details link',
      'parcel pending wrong address pay small fee',
      'crypto investment quick profit withdraw fee',
      'police case fir filed against you settle amount'
    ],
    safe: [
      'are we still on for lunch tomorrow i will bring the books',
      'what time should i come home for dinner tonight',
      'the delivery is scheduled for tuesday between five and seven',
      'please review the attached report and send your comments by friday',
      'happy birthday wish you a wonderful year ahead',
      'meeting has been moved to three pm in the conference room',
      'can you pick up milk and bread on your way home',
      'the bank statement for last month is ready in the app',
      'thanks for the update see you next week',
      'doctor appointment confirmed for monday morning',
      'i will share the photos after the trip',
      'your order has been delivered thank you for shopping',
      'class notes are uploaded to the drive',
      'let us catch up over coffee this weekend',
      'the test results are normal no need to worry',
      'reminder to submit the assignment before sunday',
      'train is running on time will reach by evening'
    ]
  };

  var STOP = { the:1, a:1, an:1, is:1, are:1, to:1, for:1, and:1, of:1, in:1, on:1, at:1,
    by:1, from:1, as:1, it:1, this:1, that:1, with:1, be:1, was:1, were:1, had:1, has:1,
    have:1, do:1, does:1, did:1, get:1, got:1, will:1, can:1, you:1, your:1, i:1, my:1, we:1 };

  function tokens(text) {
    return (String(text).toLowerCase().match(/[a-z]+/g) || []).filter(function (w) {
      return w.length > 2 && !STOP[w];
    });
  }

  var model = (function () {
    var counts = { scam: {}, safe: {} };
    var totals = { scam: 0, safe: 0 };
    var vocab = {};
    ['scam', 'safe'].forEach(function (cls) {
      TRAIN[cls].forEach(function (line) {
        tokens(line).forEach(function (w) {
          counts[cls][w] = (counts[cls][w] || 0) + 1;
          totals[cls] += 1;
          vocab[w] = true;
        });
      });
    });
    var V = Object.keys(vocab).length + 1;
    return function likelihood(text) {
      var words = tokens(text);
      if (!words.length) return 0.5;
      var logScam = 0, logSafe = 0;
      words.forEach(function (w) {
        logScam += Math.log(((counts.scam[w] || 0) + 1) / (totals.scam + V));
        logSafe += Math.log(((counts.safe[w] || 0) + 1) / (totals.safe + V));
      });
      var pScam = 1 / (1 + Math.exp(Math.max(-50, Math.min(50, logSafe - logScam))));
      return pScam;
    };
  })();

  /* ---------- Quick-check questions ---------- */
  var QUIZ = [
    { id: 'q-secret', text: 'Did they tell you not to tell anyone, or to keep it secret?', weight: 4, title: 'They asked for secrecy', detail: 'A real organisation has no reason to hide this from your family.' },
    { id: 'q-otp', text: 'Did they ask for an OTP, PIN, password or card details?', weight: 5, title: 'They asked for an OTP or password', detail: 'This alone is enough to know it is a scam.' },
    { id: 'q-urgent', text: 'Did they say you must act right now or face arrest / your account being blocked?', weight: 3, title: 'They used pressure and threats', detail: 'Pressure is used to stop you from thinking clearly.' },
    { id: 'q-money', text: 'Did they ask you to transfer money, pay a fee, or click a link?', weight: 4, title: 'They asked for money or a link', detail: 'This is how the loss actually happens.' },
    { id: 'q-authority', text: 'Did they claim to be police, CBI, a bank or the government?', weight: 3, title: 'They claimed to be an authority', detail: 'Always verify on a number you find yourself, never one they give you.' }
  ];

  /* ---------- Verdict copy ---------- */
  var VERDICTS = {
    high: {
      kicker: 'High risk — stop now',
      icon: '!',
      title: 'This looks like a scam. Do not act.',
      text: 'Do not share anything, do not click, do not pay. Put the phone down and check with someone you trust before doing anything at all.'
    },
    medium: {
      kicker: 'Be careful',
      icon: '?',
      title: 'Warning signs found.',
      text: 'This could be a scam. Pause and verify everything with an official number you find yourself before you reply or pay.'
    },
    low: {
      kicker: 'Low risk',
      icon: '✓',
      title: 'No obvious scam signs — but stay alert.',
      text: 'We did not find the common warning signs. Even so, never share an OTP or pay someone you have not independently verified.'
    }
  };

  var STEPS = {
    high: [
      'Stop. Do not share any OTP, PIN, password or card details.',
      'Hang up or close the message. Do not tap any link.',
      'Tell a family member or friend what happened — right now.',
      'Verify on your own: call your bank or the police using the number printed on your card or found on their official website, not a number they gave you.',
      'If you lost money, call 1930 immediately or report at cybercrime.gov.in.'
    ],
    medium: [
      'Pause. Do not send money or share any OTP or card details yet.',
      'Do not click links sent to you — open the official app or website yourself.',
      'Ask someone you trust to look at it with you.',
      'Check independently using a phone number you found yourself, not one in the message.'
    ],
    low: [
      'Never share an OTP, PIN or password with anyone.',
      'If anything feels off, stop and call someone you trust.',
      'Verify using a number you find yourself — not one given in the message.',
      'If you ever lose money, call 1930 right away.'
    ]
  };

  /* ---------- Elements ---------- */
  var $ = function (s) { return document.querySelector(s); };
  var tabs = Array.prototype.slice.call(document.querySelectorAll('.mode-tab'));
  var panels = {
    message: $('#panel-message'),
    call: $('#panel-call'),
    quiz: $('#panel-quiz')
  };
  var messageInput = $('#message-input');
  var callInput = $('#call-input');
  var quizList = $('#quiz-list');
  var resultSection = $('#result-section');
  var verdictBox = $('#verdict');
  var errorEl = null;

  var currentMode = 'message';
  var lastSpoken = '';

  /* ---------- Build the quiz ---------- */
  function buildQuiz() {
    QUIZ.forEach(function (q) {
      var row = document.createElement('div');
      row.className = 'quiz-item';

      var label = document.createElement('span');
      label.textContent = q.text;
      label.id = q.id + '-label';
      row.appendChild(label);

      var group = document.createElement('div');
      group.className = 'quiz-yesno';
      group.setAttribute('role', 'group');
      group.setAttribute('aria-labelledby', q.id + '-label');

      ['No', 'Yes'].forEach(function (word) {
        var wrap = document.createElement('label');
        var input = document.createElement('input');
        input.type = 'radio';
        input.name = q.id;
        input.value = word;
        var face = document.createElement('span');
        face.textContent = word;
        wrap.appendChild(input);
        wrap.appendChild(face);
        group.appendChild(wrap);
      });

      row.appendChild(group);
      quizList.appendChild(row);
    });
  }

  /* ---------- Tab switching ---------- */
  tabs.forEach(function (tab) {
    tab.addEventListener('click', function () {
      currentMode = tab.dataset.mode;
      tabs.forEach(function (t) {
        var active = t === tab;
        t.classList.toggle('is-active', active);
        t.setAttribute('aria-selected', active ? 'true' : 'false');
      });
      Object.keys(panels).forEach(function (key) {
        var active = key === currentMode;
        panels[key].classList.toggle('is-active', active);
        panels[key].hidden = !active;
      });
      hideError();
      stopSpeaking();
    });
  });

  /* ---------- Error helper ---------- */
  function showError() {
    if (!errorEl) {
      errorEl = document.createElement('p');
      errorEl.className = 'input-error';
      errorEl.setAttribute('role', 'alert');
      errorEl.textContent = 'Please paste the message, describe the call, or answer the questions first.';
      $('.checker-actions').insertBefore(errorEl, $('#check-btn'));
    }
    errorEl.hidden = false;
    if (currentMode === 'quiz') {
      quizList.querySelector('input').focus();
    } else {
      (currentMode === 'message' ? messageInput : callInput).focus();
    }
  }
  function hideError() {
    if (errorEl) errorEl.hidden = true;
  }

  /* ---------- Analysis ---------- */
  function analyseText(text) {
    if (!text || text.trim().length < 8) return null;

    var flags = TEXT_FLAGS.filter(function (f) { return f.pattern.test(text); });
    var score = flags.reduce(function (sum, f) { return sum + f.weight; }, 0);
    var chance = model(text);
    var level = flags.some(function (f) { return f.weight === 5; }) || score >= 7 || (score >= 5 && chance >= 0.8)
      ? 'high'
      : score >= 3 || chance >= 0.9 ? 'medium' : 'low';
    return { level: level, flags: flags, score: score, chance: chance };
  }

  function analyseQuiz() {
    var yes = 0;
    var flags = [];
    QUIZ.forEach(function (q) {
      var chosen = quizList.querySelector('input[name="' + q.id + '"]:checked');
      if (chosen && chosen.value === 'Yes') {
        yes += 1;
        flags.push({ title: q.title, detail: q.detail });
      }
    });
    if (yes === 0 && !quizList.querySelector('input:checked')) return null;
    var level = yes >= 3 ? 'high' : yes === 2 ? 'medium' : 'low';
    return { level: level, flags: flags, score: yes };
  }

  /* ---------- Render result ---------- */
  function render(result) {
    var v = VERDICTS[result.level];
    verdictBox.className = 'verdict ' + result.level;
    $('#verdict-icon').textContent = v.icon;
    $('#verdict-kicker').textContent = v.kicker;
    $('#verdict-title').textContent = v.title;
    $('#verdict-text').textContent = v.text;

    var conf = $('#confidence');
    if (typeof result.chance === 'number') {
      conf.hidden = false;
      conf.textContent = 'On-device scam-likelihood estimate: ' + Math.round(result.chance * 100) + '%';
    } else {
      conf.hidden = true;
    }

    var flagList = $('#flag-list');
    flagList.innerHTML = '';
    $('#flag-count').textContent = result.flags.length;
    if (!result.flags.length) {
      var li = document.createElement('li');
      li.className = 'no-flags';
      li.textContent = 'No common warning signs were matched.';
      flagList.appendChild(li);
    } else {
      result.flags.forEach(function (f) {
        var li = document.createElement('li');
        var dot = document.createElement('span');
        dot.className = 'flag-dot';
        dot.setAttribute('aria-hidden', 'true');
        var copy = document.createElement('div');
        var title = document.createElement('strong');
        title.textContent = f.title;
        var detail = document.createElement('span');
        detail.textContent = f.detail;
        copy.appendChild(title);
        copy.appendChild(detail);
        li.appendChild(dot);
        li.appendChild(copy);
        flagList.appendChild(li);
      });
    }

    var steps = $('#steps-list');
    steps.innerHTML = '';
    STEPS[result.level].forEach(function (s) {
      var li = document.createElement('li');
      li.textContent = s;
      steps.appendChild(li);
    });

    lastSpoken = [
      v.title + '. ' + v.text,
      result.flags.length ? 'Warning signs: ' + result.flags.map(function (f) { return f.title; }).join('. ') + '.' : '',
      'What to do: ' + STEPS[result.level].join('. ') + '.'
    ].filter(Boolean).join(' ');

    resultSection.hidden = false;
    resultSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  /* ---------- Text to speech ---------- */
  function stopSpeaking() {
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    var btn = $('#speak-btn');
    btn.classList.remove('is-speaking');
    btn.lastChild.textContent = ' Read this out loud';
  }

  $('#speak-btn').addEventListener('click', function () {
    if (!('speechSynthesis' in window)) {
      this.disabled = true;
      this.title = 'Read-aloud is not supported in this browser.';
      return;
    }
    if (this.classList.contains('is-speaking')) { stopSpeaking(); return; }
    window.speechSynthesis.cancel();
    var utter = new SpeechSynthesisUtterance(lastSpoken);
    utter.lang = 'en-IN';
    utter.rate = 0.94;
    utter.pitch = 1;
    var btn = this;
    btn.classList.add('is-speaking');
    btn.lastChild.textContent = ' Stop reading';
    utter.onend = stopSpeaking;
    utter.onerror = stopSpeaking;
    window.speechSynthesis.speak(utter);
  });

  /* ---------- Buttons ---------- */
  $('#check-btn').addEventListener('click', function () {
    hideError();
    stopSpeaking();
    var result = currentMode === 'quiz'
      ? analyseQuiz()
      : analyseText(currentMode === 'message' ? messageInput.value : callInput.value);
    if (!result) { showError(); return; }
    render(result);
  });

  $('#clear-btn').addEventListener('click', function () {
    messageInput.value = '';
    callInput.value = '';
    Array.prototype.forEach.call(quizList.querySelectorAll('input'), function (i) { i.checked = false; });
    hideError();
    stopSpeaking();
    resultSection.hidden = true;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  $('#again-btn').addEventListener('click', function () {
    stopSpeaking();
    resultSection.hidden = true;
    $('.checker-card').scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  /* ---------- Init ---------- */
  buildQuiz();
})();
