let user = null;
let videos = [];
let page = '';
let selected = null;
let courses = [];
let courseId = null;

const app = document.querySelector('#app');

const labels = {
  pending: 'در انتظار بررسی',
  revision: 'نیازمند اصلاح',
  ready: 'آماده انتشار',
  published: 'منتشر شده'
};

const icons = {
  pending: '◷',
  revision: '✎',
  ready: '✓',
  published: '▣'
};

const esc = x => String(x ?? '').replace(/[&<>"']/g, c => ({
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;'
}[c]));

const fa = n => new Intl.NumberFormat('fa-IR').format(n);

const date = t => new Intl.DateTimeFormat('fa-IR', {
  dateStyle: 'medium',
  timeStyle: 'short'
}).format(new Date(t * 1000));

// اتصال به داده‌های آزمایشی نسخه GitHub Pages
async function api(url, data) {
  return demoApi(url, data);
}

function toast(s) {
  const t = document.querySelector('#toast');
  t.textContent = s;
  t.classList.add('show');

  setTimeout(() => {
    t.classList.remove('show');
  }, 3500);
}

function badge(s) {
  return `<span class="badge ${s}">● ${labels[s] || esc(s)}</span>`;
}

function title(v) {
  return esc(
    v.video_name ||
    [v.student, v.exercise ?? '—', v.number ?? '—'].join('_')
  );
}

function login() {
  app.innerHTML = `
    <div class="login">
      <div class="login-box">
        <div class="brand">
          <span class="brand-icon">✳</span> هم‌مسیر
        </div>

        <h1 style="margin-top:25px">به کارگاه خوش آمدید</h1>
        <p>برای مشاهده و پیگیری ویدیوهای دوره وارد شوید.</p>

        <form id="login" style="margin-top:23px">
          <div class="field">
            <label>نام کاربری</label>
            <input name="username" required autocomplete="username">
          </div>

          <div class="field">
            <label>رمز عبور</label>
            <input type="password" name="password"
              required autocomplete="current-password">
          </div>

          <div class="error" id="error"></div>
          <button class="btn">ورود به حساب</button>
        </form>

        <div class="demo">
          پیش‌نمایش محلی مرورگر<br>
          مدرس: teacher / Teacher123!<br>
          دانشجو: student / Student123!<br>
          اطلاعات بین دستگاه‌ها مشترک نیست.
        </div>
      </div>
    </div>
  `;

  document.querySelector('#login').onsubmit = async e => {
    e.preventDefault();

    try {
      const data = Object.fromEntries(new FormData(e.currentTarget));
      await api('/login', data);
      user = await api('/me');
      await go(user.role === 'teacher' ? 'queue' : 'dashboard');
    } catch (error) {
      document.querySelector('#error').textContent = error.message;
    }
  };
}

function layout(content) {
  const teacher = user.role === 'teacher';

  const items = teacher
    ? [
        ['queue', '▦', 'صف بررسی ویدیوها'],
        ['overview', '▤', 'عملکرد دانشجویان'],
        ['courses', '▧', 'مدیریت دوره‌ها'],
        ['accounts', '♙', 'مدیریت حساب‌ها'],
        ['notifications', '♧', 'اعلان‌ها']
      ]
    : [
        ['dashboard', '▦', 'داشبورد'],
        ['mine', '▣', 'ویدیوهای من'],
        ['new', '＋', 'ثبت ویدیوی جدید'],
        ['notifications', '♧', 'اعلان‌ها']
      ];

  app.innerHTML = `
    <div class="layout">
      <aside class="sidebar">
        <div class="brand">
          <span class="brand-icon">✳</span> هم‌مسیر
        </div>

        <div class="brand-sub">کارگاه تولید محتوای ویدیویی</div>
        <div class="nav-label">فضای ${teacher ? 'مدرس' : 'دانشجو'}</div>

        <nav class="nav">
          ${items.map(([id, icon, label]) => `
            <button data-go="${id}"
              class="${page === id ? 'active' : ''}">
              <span>${icon}</span>${label}
            </button>
          `).join('')}
        </nav>

        <div class="side-bottom">
          <div class="tip">
            <strong>هر نسخه، یک قدم بهتر.</strong>
            از اولین ایده تا انتشار، مسیر پیشرفت ویدیوها اینجاست.
          </div>

          <div class="profile">
            <div class="avatar">${esc(user.name[0])}</div>
            <div>
              ${esc(user.name)}
              <small>${teacher ? 'مدرس' : 'دانشجوی دوره'}</small>
            </div>
            <button id="logout" title="خروج">⇥</button>
          </div>
        </div>
      </aside>

      <main class="main">
        <div class="top">
          <b><span class="dot"></span>کارگاه تولید محتوا</b>
          <span>
            ${new Intl.DateTimeFormat('fa-IR', {
              dateStyle: 'long'
            }).format(new Date())}
          </span>
        </div>

        <div class="course-switch">
          <label for="courseSelect">دوره فعال</label>
          <select id="courseSelect">
            ${courses.map(c => `
              <option value="${esc(c.id)}"
                ${String(c.id) === String(courseId) ? 'selected' : ''}>
                ${esc(c.name)}
              </option>
            `).join('')}
          </select>
        </div>

        ${content}

        <p style="text-align:left;margin-top:25px">
          هم‌مسیر · جایی برای بهتر ساختن
        </p>

        <button class="btn light mobile-head" id="logoutMobile">
          خروج از حساب
        </button>
      </main>
    </div>
  `;

  document.querySelectorAll('[data-go]').forEach(x => {
    x.onclick = () => go(x.dataset.go);
  });

  document.querySelector('#courseSelect').onchange = e => {
    courseId = e.target.value;
    go(teacher ? 'queue' : 'dashboard');
  };

  document.querySelector('#logout').onclick = logout;
  document.querySelector('#logoutMobile').onclick = logout;
}

async function logout() {
  await api('/logout', {});
  user = null;
  login();
}

function heading(name, sub, button = '') {
  return `
    <div class="heading">
      <div>
        <h1>${name}</h1>
        <p>${sub}</p>
      </div>
      ${button}
    </div>
  `;
}

function stats() {
  return `
    <div class="cards">
      ${Object.keys(labels).map(s => `
        <div class="card">
          <small>${labels[s]}</small>
          <span class="icon">${icons[s]}</span>
          <strong>${fa(videos.filter(v => v.status === s).length)}</strong>
        </div>
      `).join('')}
    </div>
  `;
}

function rows(list, teacher = false) {
  if (!list.length) {
    return `
      <div class="panel empty">
        <div class="empty-icon">◌</div>
        <h3>هنوز ویدیویی اینجا نیست</h3>
        <p>
          ${teacher
            ? 'ویدیوهای ثبت‌شده دانشجویان در این بخش نمایش داده می‌شوند.'
            : 'برای شروع، اولین ویدیوی خود را ثبت کنید.'}
        </p>
        ${teacher ? '' : `
          <button class="btn" data-go="new">ثبت اولین ویدیو</button>
        `}
      </div>
    `;
  }

  return `
    <div class="tablewrap">
      <table>
        <thead>
          <tr>
            <th>دانشجو / ویدیو</th>
            <th>تمرین</th>
            <th>آخرین نسخه</th>
            <th>وضعیت</th>
            <th></th>
          </tr>
        </thead>

        <tbody>
          ${list.map(v => `
            <tr>
              <td><strong>${title(v)}</strong></td>
              <td>تمرین ${esc(v.exercise ?? '—')}</td>
              <td>
                V${String(v.version_count).padStart(2, '0')}<br>
                <span class="helper">${date(v.updated)}</span>
              </td>
              <td>${badge(v.status)}</td>
              <td>
                <button class="btn ${teacher ? '' : 'soft'}"
                  data-video="${esc(v.id)}">
                  ${teacher ? 'بررسی و بازخورد' : 'مشاهده جزئیات'} ←
                </button>
              </td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>
  `;
}

function bindVideos() {
  document.querySelectorAll('[data-video]').forEach(b => {
    b.onclick = () => detail(b.dataset.video);
  });
}

async function go(p) {
  page = p;

  try {
    courses = await api('/courses');

    if (!courses.some(c => String(c.id) === String(courseId))) {
      courseId = courses[0]?.id || null;
    }

    videos = courseId
      ? await api('/videos?course=' + courseId)
      : [];

    if (p === 'accounts') return accounts();
    if (p === 'notifications') return notifications();
    if (p === 'courses') return courseManagement();
    if (p === 'new') return newVideo();
    if (p === 'detail') return detail(selected);

    const teacher = user.role === 'teacher';

    if (p === 'overview' || p === 'dashboard') {
      return overview(teacher);
    }

    if (p === 'mine') {
      layout(
        heading(
          'ویدیوهای من',
          'ویدیوها و وضعیت هر کدام را دنبال کنید.',
          '<button class="btn" data-go="new">ثبت ویدیوی جدید</button>'
        ) +
        stats() +
        '<h2>همه ویدیوها</h2>' +
        rows(videos)
      );

      bindVideos();
      return;
    }

    if (p === 'queue') {
      layout(
        heading(
          'صف بررسی',
          'ویدیوهای دانشجویان را بررسی کنید و بازخورد بدهید.'
        ) +
        stats() +
        `
          <div class="row between">
            <h2>ویدیوهای کلاس</h2>
            <span class="helper">${fa(videos.length)} ویدیو در این نما</span>
          </div>

          <div class="panel row">
            <input id="search"
              placeholder="جست‌وجوی نام یا شماره تمرین"
              style="flex:1;min-width:140px">

            <select id="filterStudent" style="flex:1">
              <option value="">همه دانشجوها</option>
              ${[...new Set(videos.map(v => v.student))].map(s => `
                <option>${esc(s)}</option>
              `).join('')}
            </select>

            <select id="filterStatus" style="flex:1">
              <option value="">همه وضعیت‌ها</option>
              ${Object.entries(labels).map(([v, t]) => `
                <option value="${v}">${t}</option>
              `).join('')}
            </select>
          </div>

          <div id="results"></div>
        `
      );

      const filter = () => {
        const q = document.querySelector('#search')
          .value.trim().toLowerCase();

        const s = document.querySelector('#filterStudent').value;
        const st = document.querySelector('#filterStatus').value;

        const filtered = videos.filter(v =>
          (!q || (v.student + ' ' + v.exercise).toLowerCase().includes(q)) &&
          (!s || v.student === s) &&
          (!st || v.status === st)
        );

        document.querySelector('#results').innerHTML = rows(filtered, true);
        bindVideos();
      };

      document.querySelector('#search').oninput = filter;
      document.querySelector('#filterStudent').onchange = filter;
      document.querySelector('#filterStatus').onchange = filter;

      filter();
    }
  } catch (error) {
    toast(error.message);
  }
}

async function overview(teacher) {
  const students = courseId
    ? await api('/users?course=' + courseId)
    : [];

  const list = teacher
    ? students
    : students.filter(s => s.id === user.id);

  layout(
    heading(
      teacher ? 'عملکرد دانشجویان' : 'داشبورد کلاس',
      'مسیر پیشرفت ویدیوها را در یک نگاه ببینید.',
      `
        <button class="btn light"
          data-go="${teacher ? 'queue' : 'mine'}">
          ${teacher ? 'صف بررسی ویدیوها' : 'ویدیوهای من'}
        </button>
      `
    ) +
    `
      <div class="summary">
        <strong>${fa(list.length)} دانشجو · ${fa(videos.length)} ویدیو</strong>
        <p>شمارش بر اساس وضعیت فعلی هر ویدیو است.</p>
      </div>

      <div class="tablewrap">
        <table>
          <thead>
            <tr>
              <th>نام دانشجو</th>
              <th>تعداد ویدیو</th>
              <th>در انتظار بررسی</th>
              <th>نیازمند اصلاح</th>
              <th>آماده انتشار</th>
              <th>منتشر شده</th>
            </tr>
          </thead>

          <tbody>
            ${list.map(s => {
              const vs = videos.filter(v => v.student_id === s.id);

              return `
                <tr>
                  <td>
                    <span class="avatar"
                      style="display:inline-grid;vertical-align:middle;margin-left:8px">
                      ${esc(s.name[0])}
                    </span>
                    ${esc(s.name)}
                  </td>
                  <td>${fa(vs.length)}</td>
                  ${Object.keys(labels).map(st => `
                    <td>${fa(vs.filter(v => v.status === st).length)}</td>
                  `).join('')}
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>
    `
  );
}

function newVideo() {
  if (!courseId) {
    toast('ابتدا باید عضو یک دوره باشید');
    return go('dashboard');
  }

  layout(
    heading(
      'ثبت ویدیوی جدید',
      'شماره تمرین را وارد کنید، سپس لینک پست تلگرام را ثبت کنید.',
      '<button class="btn light" data-go="mine">بازگشت به ویدیوهای من</button>'
    ) +
    `
      <form id="newForm" class="panel">
        <div class="formgrid">
          <div>
            <h2>▣ مشخصات ویدیو</h2>
            <p>شماره تمرین را مشخص کنید. شماره نسخه خودکار تعیین می‌شود.</p>

            <div class="field" style="margin-top:15px">
              <label>شماره تمرین</label>
              <input name="exercise" placeholder="مثلاً ۰۵"
                maxlength="50" required>
            </div>

            <div class="summary">
              اگر برای این تمرین قبلاً ویدیو ثبت کرده باشید،
              فایل جدید به عنوان نسخه بعدی همان تمرین ثبت می‌شود.
            </div>
          </div>

          <div>
            <h2>✎ لینک‌ها و توضیحات</h2>

            <div class="field">
              <label>لینک کارزار یا صفحه مرتبط (اختیاری)</label>
              <input type="url" name="campaign"
                placeholder="https://example.com">
            </div>

            <div class="field">
              <label>لینک پیام ویدیو در تلگرام</label>
              <input type="url" name="telegram"
                placeholder="https://t.me/..." required>
            </div>

            <div class="field">
              <label>توضیح ویدیو (اختیاری)</label>
              <textarea name="description"
                placeholder="اگر نکته‌ای برای مدرس دارید، اینجا بنویسید...">
              </textarea>
            </div>
          </div>
        </div>

        <div class="row between"
          style="border-top:1px solid #edf2ef;padding-top:16px">
          <p>فایل ویدیو در تلگرام می‌ماند.</p>
          <button class="btn">ثبت و ارسال نسخه</button>
        </div>
      </form>
    `
  );

  document.querySelector('#newForm').onsubmit = async e => {
    e.preventDefault();

    try {
      const data = Object.fromEntries(new FormData(e.currentTarget));

      const r = await api('/videos', {
        ...data,
        course_id: courseId
      });

      toast('نسخه ' + fa(r.version) + ' ثبت شد');
      await detail(r.id);
    } catch (error) {
      toast(error.message);
    }
  };
}

async function courseManagement() {
  if (user.role !== 'teacher') return go('dashboard');

  let students = await api('/users');
  students = students.filter(u => u.role === 'student');

  layout(
    heading(
      'مدیریت دوره‌ها',
      'دوره بسازید و دانشجویان موجود را به آن اضافه کنید.'
    ) +
    `
      <div class="formgrid">
        <form id="addCourse" class="panel">
          <h2>ایجاد دوره جدید</h2>

          <div class="field">
            <label>نام دوره یا عنوان کارزار</label>
            <input name="name" required maxlength="100"
              placeholder="مثلاً دوره تولید محتوا — دوره ۲">
          </div>

          <button class="btn">ایجاد دوره</button>
        </form>

        <form id="enroll" class="panel">
          <h2>افزودن دانشجو به دوره</h2>

          <div class="field">
            <label>دوره</label>
            <select name="course_id" required>
              ${courses.map(c => `
                <option value="${esc(c.id)}"
                  ${String(c.id) === String(courseId) ? 'selected' : ''}>
                  ${esc(c.name)}
                </option>
              `).join('')}
            </select>
          </div>

          <div class="field">
            <label>دانشجو</label>
            <select name="user_id" required>
              ${students.map(u => `
                <option value="${esc(u.id)}">${esc(u.name)}</option>
              `).join('')}
            </select>
          </div>

          <button class="btn"
            ${!courses.length || !students.length ? 'disabled' : ''}>
            افزودن دانشجو
          </button>

          <p>حساب‌های جدید را از بخش مدیریت حساب‌ها بسازید.</p>
        </form>
      </div>
    `
  );

  document.querySelector('#addCourse').onsubmit = async e => {
    e.preventDefault();

    try {
      const r = await api(
        '/courses',
        Object.fromEntries(new FormData(e.currentTarget))
      );

      courseId = r.id;
      toast('دوره ایجاد شد');
      await go('courses');
    } catch (error) {
      toast(error.message);
    }
  };

  document.querySelector('#enroll').onsubmit = async e => {
    e.preventDefault();

    try {
      await api(
        '/enroll',
        Object.fromEntries(new FormData(e.currentTarget))
      );

      toast('دانشجو به دوره اضافه شد');
    } catch (error) {
      toast(error.message);
    }
  };
}

async function accounts() {
  const users = await api('/users');

  layout(
    heading(
      'مدیریت حساب‌ها',
      'حساب دانشجو بسازید و مشخصات حساب‌ها را ویرایش کنید.'
    ) +
    `
      <form id="createUser" class="panel">
        <h2>حساب جدید</h2>

        <div class="formgrid">
          <div class="field">
            <label>نام</label>
            <input name="name" required>
          </div>

          <div class="field">
            <label>نام کاربری</label>
            <input name="username" required>
          </div>

          <div class="field">
            <label>رمز عبور</label>
            <input name="password" type="password" minlength="10"
              required autocomplete="new-password">
          </div>

          <div class="field">
            <label>نقش</label>
            <select name="role">
              <option value="student">دانشجو</option>
            </select>
          </div>
        </div>

        <button class="btn">ساخت حساب</button>
      </form>

      <div class="panel">
        <h2>حساب‌های موجود</h2>

        ${users.map(u => `
          <form class="account-edit row" style="margin:12px 0"
            data-id="${esc(u.id)}">

            <span>
              ${esc(u.username)} ·
              ${u.role === 'teacher' ? 'مدرس' : 'دانشجو'}
            </span>

            <input name="name" value="${esc(u.name)}" required>

            <input name="password" type="password" minlength="10"
              placeholder="رمز جدید (اختیاری)"
              autocomplete="new-password">

            <button class="btn soft">ذخیره</button>
          </form>
        `).join('')}
      </div>
    `
  );

  document.querySelector('#createUser').onsubmit = async e => {
    e.preventDefault();

    try {
      await api(
        '/users',
        Object.fromEntries(new FormData(e.currentTarget))
      );

      toast('حساب ساخته شد');
      await go('accounts');
    } catch (error) {
      toast(error.message);
    }
  };

  document.querySelectorAll('.account-edit').forEach(f => {
    f.onsubmit = async e => {
      e.preventDefault();

      try {
        await api('/users/update', {
          ...Object.fromEntries(new FormData(e.currentTarget)),
          id: f.dataset.id
        });

        toast('حساب به‌روز شد');
        await go('accounts');
      } catch (error) {
        toast(error.message);
      }
    };
  });
}

async function notifications() {
  const ns = await api('/notifications');

  layout(
    heading(
      'اعلان‌ها',
      'آخرین بازخوردها و تغییرات ویدیوها.'
    ) +
    `
      <div class="panel">
        ${ns.length ? ns.map(n => `
          <div class="row between"
            style="padding:12px;border-bottom:1px solid #eee">
            <span>
              ${n.seen ? '' : '● '}
              ${esc(n.message)} · ${date(n.created)}
            </span>
            <button class="btn soft" data-video="${esc(n.video_id)}">
              مشاهده
            </button>
          </div>
        `).join('') : 'اعلانی وجود ندارد.'}
      </div>

      <button id="readAll" class="btn">
        علامت‌گذاری همه به عنوان خوانده شده
      </button>
    `
  );

  bindVideos();

  document.querySelector('#readAll').onclick = async () => {
    try {
      await api('/notifications/read', {});
      await notifications();
    } catch (error) {
      toast(error.message);
    }
  };
}

async function detail(id) {
  selected = id;
  page = 'detail';

  try {
    const { video: v, versions } = await api('/videos/' + id);
    const teacher = user.role === 'teacher';
    const last = versions[0];

    const currentStep = {
      pending: 1,
      revision: 1,
      ready: 2,
      published: 3
    }[v.status];

    const progress = {
      pending: 26.67,
      revision: 26.67,
      ready: 53.33,
      published: 80
    }[v.status];

    layout(
      heading(
        title(v),
        `تمرین ${esc(v.exercise ?? '—')} · نسخه ${fa(last.number)}`,
        `
          <button class="btn light"
            data-go="${teacher ? 'queue' : 'mine'}">
            بازگشت
          </button>
        `
      ) +
      `
        <div class="panel">
          <div class="step-track">
            <div class="step-fill" style="width:${progress}%"></div>

            <div class="steps">
              ${[
                'ثبت ویدیو',
                'بررسی استاد',
                'آماده انتشار',
                'منتشر شده'
              ].map((x, i) => `
                <span class="step ${i <= currentStep ? 'on' : ''}">
                  <b>${fa(i + 1)}</b>
                  <span>${x}</span>
                </span>
              `).join('')}
            </div>
          </div>

          ${v.status === 'revision' ? `
            <p class="revision-note">
              در حال اصلاح توسط دانشجو؛ پس از ارسال نسخه جدید،
              بررسی ادامه پیدا می‌کند.
            </p>
          ` : ''}
        </div>

        <div class="panel">
          <div class="row between">
            <h2>اطلاعات ویدیو</h2>
            ${badge(v.status)}
          </div>

          <p>
            دانشجو: ${esc(v.student)} ·
            تمرین ${esc(v.exercise ?? '—')} ·
            ویدیوی ${esc(v.number ?? '—')}
          </p>

          ${v.campaign ? `
            <p style="margin-top:14px">
              <a class="btn soft link-button"
                target="_blank" rel="noopener noreferrer"
                href="${esc(v.campaign)}">
                مشاهده کارزار مربوطه ↗
              </a>
            </p>
          ` : ''}

          ${v.description ? `
            <div class="feedback">${esc(v.description)}</div>
          ` : ''}
        </div>

        ${versions.map((x, i) => `
          <div class="panel version">
            <div class="row between">
              <h2>
                ${i === 0 ? 'نسخه فعلی' : 'نسخه قبلی'} —
                V${String(x.number).padStart(2, '0')}
              </h2>
              ${i === 0 ? badge(v.status) : ''}
            </div>

            <p>ارسال: ${date(x.created)}</p>

            <div style="margin:16px 0">
              <a class="btn soft link-button"
                href="${esc(x.telegram)}"
                target="_blank" rel="noopener noreferrer">
                مشاهده ویدیو در تلگرام ↗
              </a>
            </div>

            ${x.student_note ? `
              <div class="feedback">
                یادداشت دانشجو: ${esc(x.student_note)}
              </div>
            ` : ''}

            ${x.feedback ? `
              <div class="feedback">
                <b>بازخورد مدرس:</b><br>
                ${esc(x.feedback)}
              </div>
            ` : '<p>هنوز بازخوردی ثبت نشده است.</p>'}

            ${x.feedback_link ? `
              <p>
                <a class="btn light link-button"
                  target="_blank" rel="noopener noreferrer"
                  href="${esc(x.feedback_link)}">
                  مشاهده بازخورد در تلگرام ↗
                </a>
              </p>
            ` : ''}

            ${x.decision ? `
              <p>
                نتیجه بررسی: ${labels[x.decision]}
                ${x.reviewed ? ' · ' + date(x.reviewed) : ''}
              </p>
            ` : ''}

            ${i === 0 && teacher && v.status === 'pending' ? `
              <hr style="border:0;border-top:1px solid #e8f0ed;margin:22px 0">

              <h3>بررسی این نسخه</h3>
              <p>برای درخواست اصلاح، نوشتن بازخورد الزامی است.</p>

              <form id="review">
                <div class="field">
                  <label>بازخورد</label>
                  <textarea name="feedback"
                    placeholder="نکات اصلاحی یا تأیید ویدیو..."></textarea>
                </div>

                <div class="field">
                  <label>لینک پیام بازخورد در تلگرام (اختیاری)</label>
                  <input type="url" name="feedback_link"
                    placeholder="https://t.me/...">
                </div>

                <div class="row">
                  <button type="submit" class="btn light"
                    name="decision" value="revision">
                    نیازمند اصلاح
                  </button>

                  <button type="submit" class="btn"
                    name="decision" value="ready">
                    آماده انتشار
                  </button>
                </div>
              </form>
            ` : ''}

            ${i === 0 && !teacher && v.status === 'revision' ? `
              <form id="version">
                <div class="field">
                  <label>لینک تلگرام نسخه اصلاح‌شده</label>
                  <input type="url" name="telegram" required
                    placeholder="https://t.me/...">
                </div>

                <button class="btn">
                  ارسال نسخه جدید برای بررسی
                </button>
              </form>
            ` : ''}

            ${i === 0 && teacher && v.status === 'ready' ? `
              <button id="publish" class="btn">
                ثبت به عنوان منتشر شده
              </button>
            ` : ''}
          </div>
        `).join('')}
      `
    );

    // فرم بازخورد مدرس
    const reviewForm = document.querySelector('#review');

    if (reviewForm) {
      reviewForm.onsubmit = async e => {
        e.preventDefault();

        try {
          const data = Object.fromEntries(
            new FormData(e.currentTarget)
          );

          data.decision = e.submitter?.value;

          if (!data.decision) {
            toast('نتیجه بررسی را انتخاب کنید');
            return;
          }

          await api('/videos/' + id + '/review', data);

          toast('بازخورد ثبت شد');
          await detail(id);
        } catch (error) {
          toast(error.message);
        }
      };
    }

    // فرم ارسال نسخه اصلاح‌شده
    const versionForm = document.querySelector('#version');

    if (versionForm) {
      versionForm.onsubmit = async e => {
        e.preventDefault();

        try {
          const data = Object.fromEntries(
            new FormData(e.currentTarget)
          );

          await api('/videos/' + id + '/version', data);

          toast('نسخه جدید ارسال شد');
          await detail(id);
        } catch (error) {
          toast(error.message);
        }
      };
    }

    // ثبت وضعیت انتشار
    const pub = document.querySelector('#publish');

    if (pub) {
      pub.onclick = async () => {
        try {
          await api('/videos/' + id + '/publish', {});

          toast('وضعیت انتشار ثبت شد');
          await detail(id);
        } catch (error) {
          toast(error.message);
        }
      };
    }
  } catch (error) {
    toast(error.message);
  }
}

// شروع برنامه
(async () => {
  try {
    user = await api('/me');

    if (user) {
      await go(user.role === 'teacher' ? 'queue' : 'dashboard');
    } else {
      login();
    }
  } catch (error) {
    app.textContent = 'ارتباط با سرور برقرار نشد.';
  }
})();
