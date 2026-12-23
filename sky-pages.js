/*
 * Fills the live sky pages from SkyEphemeris. All of the arithmetic
 * stays in the browser. This file does not call a server.
 */
(function () {
    'use strict';

    var BODIES = [
        { name: 'Sun', href: '/?focus=Sun', closest: 'Next perihelion' },
        { name: 'Moon', href: '/moon.html', closest: 'Next perigee' },
        { name: 'Mercury', href: '/mercury.html', closest: 'Next closest' },
        { name: 'Venus', href: '/venus.html', closest: 'Next closest' },
        { name: 'Mars', href: '/mars.html', closest: 'Next closest' },
        { name: 'Jupiter', href: '/jupiter.html', closest: 'Next closest' },
        { name: 'Saturn', href: '/saturn.html', closest: 'Next closest' },
        { name: 'Uranus', href: '/uranus.html', closest: 'Next closest' },
        { name: 'Neptune', href: '/neptune.html', closest: 'Next closest' },
        { name: 'Pluto', href: '/?focus=Pluto', closest: 'Next closest' }
    ];

    var DISTANCE_PAGE = {
        Sun: '/distance/sun/',
        Moon: '/distance/moon/',
        Mercury: '/distance/mercury/',
        Venus: '/distance/venus/',
        Mars: '/distance/mars/',
        Jupiter: '/distance/jupiter/',
        Saturn: '/distance/saturn/',
        Uranus: '/distance/uranus/',
        Neptune: '/distance/neptune/',
        Pluto: '/distance/pluto/'
    };

    var DIAMETERS = [
        { name: 'Mercury', km: 4879, earth: '0.38', color: '#9a9a9a', href: '/mercury.html' },
        { name: 'Venus', km: 12104, earth: '0.95', color: '#e6c98a', href: '/venus.html' },
        { name: 'Earth', km: 12756, earth: '1.00', color: '#4f86c6', href: '/earth.html' },
        { name: 'Mars', km: 6792, earth: '0.53', color: '#d06a3a', href: '/mars.html' },
        { name: 'Jupiter', km: 142984, earth: '11.21', color: '#e0b15a', href: '/jupiter.html' },
        { name: 'Saturn', km: 120536, earth: '9.45', color: '#ead7a8', href: '/saturn.html' },
        { name: 'Uranus', km: 51118, earth: '4.01', color: '#8fd0dc', href: '/uranus.html' },
        { name: 'Neptune', km: 49528, earth: '3.88', color: '#3d62c8', href: '/neptune.html' }
    ];

    var GLARE_DEG = 15;

    function pageKind() {
        return document.body.getAttribute('data-sky');
    }

    function el(tag, className, text) {
        var node = document.createElement(tag);
        if (className) node.className = className;
        if (text != null) node.textContent = text;
        return node;
    }

    function anchor(href, text) {
        var a = document.createElement('a');
        a.href = href;
        a.textContent = text;
        return a;
    }

    function clear(node) {
        while (node.firstChild) node.removeChild(node.firstChild);
    }

    function zh() {
        return window.AuxI18n && window.AuxI18n.isZh && window.AuxI18n.isZh();
    }

    function language() {
        return window.SiteLanguage && window.SiteLanguage.read ? window.SiteLanguage.read() : (zh() ? 'zh' : 'en');
    }

    function extended() { return language() === 'vi' || language() === 'fr'; }
    function localized(vi, fr) { return language() === 'vi' ? vi : fr; }
    function latin() { return language() === 'pt' || language() === 'es' || extended(); }

    function tr(en, cn) {
        if (latin()) return window.SiteLanguage.t(en);
        return window.AuxI18n && window.AuxI18n.t ? window.AuxI18n.t(en, cn) : en;
    }

    function nameOf(name) {
        if (latin()) return window.SiteLanguage.t(name);
        return window.AuxI18n && window.AuxI18n.name ? window.AuxI18n.name(name) : name;
    }

    function phaseOf(name) {
        if (latin()) return window.SiteLanguage.t(name);
        return window.AuxI18n && window.AuxI18n.phase ? window.AuxI18n.phase(name) : name;
    }

    // The ephemeris returns pre-rounded English display strings. Preserve
    // significant trailing zeroes and change only digit separators.
    function localNumbers(value) {
        if (language() === 'fr') return String(value).replace(/,/g,' ').replace(/\./g,',');
        return latin() ? String(value).replace(/[.,]/g, mark => mark === '.' ? ',' : '.') : value;
    }

    function valueOf(value) {
        if ((!zh() && !latin()) || value == null) return value;
        if (extended()) return localNumbers(value)
            .replace(/ million miles/g,localized(' triệu dặm',' millions de miles'))
            .replace(/ million km/g,localized(' triệu km',' millions de km'))
            .replace(/ AU/g,localized(' AU',' UA')).replace(/ miles/g,localized(' dặm',' miles'));
        if (latin()) {
            return localNumbers(value).replace(/ million miles/g, language() === 'es' ? ' millones de millas' : ' milhões de milhas')
                .replace(/ million km/g, language() === 'es' ? ' millones de km' : ' milhões de km')
                .replace(/ AU/g, ' UA')
                .replace(/ miles/g, language() === 'es' ? ' millas' : ' milhas');
        }
        return String(value)
            .replace(/ million miles/g, ' 百万英里')
            .replace(/ million km/g, ' 百万千米')
            .replace(/ km\/s/g, ' 千米/秒')
            .replace(/ miles/g, ' 英里')
            .replace(/ km/g, ' 千米')
            .replace(/ min/g, ' 分钟')
            .replace(/ h/g, ' 小时')
            .replace(/ s/g, ' 秒');
    }

    function errorOf(sky, name) {
        var text = sky.errorPhrase(name);
        if (extended()) return localNumbers(text)
            .replace('a few kilometres', localized('vài kilômét','quelques kilomètres'))
            .replace('about ',localized('khoảng ','environ ')).replace('million km',localized('triệu km','millions de km'));
        if (latin()) return localNumbers(text).replace('a few kilometres', language() === 'es' ? 'unos kilómetros' : 'alguns quilômetros')
            .replace('about ', language() === 'es' ? 'aprox. ' : 'cerca de ').replace('million km', language() === 'es' ? 'millones de km' : 'milhões de km');
        if (!zh()) return text;
        return text
            .replace('a few kilometres', '几千米')
            .replace('about ', '约 ')
            .replace('million km', '百万千米')
            .replace(' km', ' 千米');
    }

    function findingOf(name) {
        var text = {
            Mercury: '水星总是离太阳不远。请在明亮的暮光中向低空寻找，并确保地平线开阔；它是最容易错过的肉眼行星。',
            Venus: '金星是最亮的行星。傍晚时它是西方最先出现的亮点，清晨时是东方最后隐去的亮点。',
            Mars: '火星呈红色。当它远离太阳时很醒目；距角较小时则会留在暮光中。',
            Jupiter: '木星是明亮而稳定的光点。星星通常会闪烁，而木星一般不会。',
            Saturn: '土星比木星暗一些，带着淡淡的金色。离开暮光后，它仍会像一颗明亮的星星。',
            Uranus: '天王星接近肉眼可见极限，通常需要黑暗的天空。这一行用于说明背景，并不保证你能看到它。',
            Neptune: '海王星太暗，肉眼无法看到，需要双筒望远镜或天文望远镜。距角使用同一个近似模型。'
        };
        if (latin()) {
            var en = {
                Mercury: 'Mercury is always close to the Sun. Look low in bright twilight with a clear horizon; it is the easiest naked-eye planet to miss.',
                Venus: 'Venus is the brightest planet. In the evening it is the first bright point in the west, and in the morning the last to disappear in the east.',
                Mars: 'Mars is red. It stands out when far from the Sun, but stays in twilight when its elongation is small.',
                Jupiter: 'Jupiter is a bright, steady point. Stars usually twinkle, while Jupiter usually does not.',
                Saturn: 'Saturn is dimmer than Jupiter and has a soft golden colour. After twilight it still looks like a bright star.',
                Uranus: 'Uranus is near the naked-eye limit and usually needs a dark sky. This row is context, not a promise that you can see it.',
                Neptune: 'Neptune is too faint for the naked eye and needs binoculars or a telescope. Its elongation uses the same approximate model.'
            };
            return window.SiteLanguage.t(en[name]);
        }
        return zh() ? (text[name] || '') : '';
    }

    const utcZh = new Intl.DateTimeFormat('zh-CN', {
        dateStyle: 'medium', timeStyle: 'short', hourCycle: 'h23', timeZone: 'UTC'
    });
    const localZh = new Intl.DateTimeFormat('zh-CN', {
        dateStyle: 'medium', timeStyle: 'short', hourCycle: 'h23'
    });
    function latinLocale() {
        if (extended()) return language();
        return language() === 'es' ? 'es-ES' : 'pt-BR';
    }
    function formatLatinDate(date, seconds, timeZone) {
        var options = {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
            hourCycle: 'h23'
        };
        if (seconds) options.second = '2-digit';
        if (timeZone) options.timeZone = timeZone;
        return new Intl.DateTimeFormat(latinLocale(), options).format(date).replace(',', '');
    }
    function localClock(sky, date) {
        if (!latin()) return sky.formatLocal(date);
        var zone = 'local time';
        try { zone = Intl.DateTimeFormat().resolvedOptions().timeZone || zone; } catch (err) { /* keep fallback */ }
        return formatLatinDate(date, false) + ' · ' + zone;
    }
    function utc(sky, date) {
        if (zh()) return utcZh.format(date) + ' UTC';
        return latin() ? formatLatinDate(date, false, 'UTC') + ' UTC' : sky.formatUtc(date);
    }

    function clockLine(sky, date) {
        if (extended()) return localized('Trình duyệt tính cho thời điểm ','Calcul dans le navigateur pour le ') + formatUtcSeconds(date)
            + localized('. Giờ trên thiết bị là ','. Votre appareil indique le ') + localClock(sky,date)
            + localized('. Nếu đồng hồ sai, kết quả cũng lệch tương ứng.','. Toute erreur de l’horloge décale les résultats d’autant.');
        if (latin()) {
            var es = language() === 'es';
            return (es ? 'Actualizado en tu navegador para ' : 'Atualizado no navegador para ') + formatUtcSeconds(date)
                + (es ? '. Tu dispositivo indica ' : '. Seu dispositivo marca ') + localClock(sky, date)
                + (es ? '. Si ese reloj está equivocado, estas cifras tienen el mismo error.' : '. Se esse relógio estiver errado, estes valores terão o mesmo erro.');
        }
        if (zh()) {
            return '浏览器计算时间为 ' + utc(sky, date)
                + '，设备本地时间为 ' + localZh.format(date)
                + '。如果设备时钟不准，数据也会按相同幅度偏移。';
        }
        return 'Computed in your browser for ' + sky.formatUtc(date)
            + '. Your device reads ' + sky.formatLocal(date)
            + '. If that clock is wrong, these figures are wrong by the same amount.';
    }

    function skyLabel(info) {
        if (info.sep < GLARE_DEG) return tr('Lost in the Sun’s glare', '消失在太阳强光中');
        if (info.sky === 'evening') return info.sep > 90 ? tr('Evening sky, up much of the night', '傍晚天空，夜间大部分时间可见') : tr('Evening sky', '傍晚天空');
        return info.sep > 90 ? tr('Morning sky, up much of the night', '清晨天空，夜间大部分时间可见') : tr('Morning sky', '清晨天空');
    }

    function skyDetail(info) {
        var hours = localNumbers(info.hours.toFixed(1).replace(/\.0$/, ''));
        var place = 'The hour figure treats the sky as turning 15° per hour and ignores your latitude and the tilt of the ecliptic, so the real clock time depends on where you are.';
        if (extended()) {
            const angle = info.sep.toFixed(0) + '°';
            if (info.sep < GLARE_DEG) return localized(
                'Chỉ cách Mặt Trời ' + angle + ', trong ngưỡng chói ' + GLARE_DEG + '° của trang. Đây là quy tắc ước tính cho mắt thường, không phải phép tính cấp sao.',
                'À seulement ' + angle + ' du Soleil, dans la limite d’éblouissement de ' + GLARE_DEG + '° retenue ici. C’est un repère à l’œil nu. La magnitude n’est pas calculée.');
            const evening = info.sky === 'evening';
            const guidance = info.sep > 90 ? (evening
                ? localized('Đã mọc khi Mặt Trời lặn. ', 'Déjà au-dessus de l’horizon au coucher du Soleil. ')
                : localized('Vẫn trên bầu trời lúc bình minh. ', 'Encore visible à l’aube. ')) : (evening
                ? localized('Nhìn về phía tây sau hoàng hôn. ', 'Regardez vers l’ouest après le coucher du Soleil. ')
                : localized('Nhìn về phía đông trước bình minh. ', 'Regardez vers l’est avant le lever du Soleil. '));
            return guidance + (evening ? localized(
                'Hành tinh cách Mặt Trời ' + angle + ' về phía đông và lặn sau Mặt Trời khoảng ' + hours + ' giờ.',
                'À ' + angle + ' à l’est du Soleil, la planète se couche environ ' + hours + ' h après lui.') : localized(
                'Hành tinh cách Mặt Trời ' + angle + ' về phía tây và mọc trước Mặt Trời khoảng ' + hours + ' giờ.',
                'À ' + angle + ' à l’ouest du Soleil, la planète se lève environ ' + hours + ' h avant lui.'))
                + localized(' Ước tính dựa trên tốc độ quay 15° mỗi giờ của bầu trời, bỏ qua vĩ độ và độ nghiêng hoàng đạo. Thời gian thực tế tùy địa điểm.',
                    ' L’estimation suppose une rotation du ciel de 15° par heure et néglige la latitude et l’inclinaison de l’écliptique. L’heure réelle dépend du lieu.');
        }
        if (latin()) {
            var es = language() === 'es';
            var suffix = es ? 'La cifra de horas supone que el cielo gira 15° por hora e ignora tu latitud y la inclinación de la eclíptica, por lo que la hora real depende del lugar de observación.' : 'A estimativa de horas considera o céu girando 15° por hora e ignora sua latitude e a inclinação da eclíptica, portanto o horário real depende do local.';
            if (info.sep < GLARE_DEG) return (es ? 'Está a solo ' : 'Está a apenas ') + info.sep.toFixed(0) + '° ' + (es ? 'del Sol, dentro del límite de brillo de ' : 'do Sol, dentro do limite de brilho de ') + GLARE_DEG + '°. ' + (es ? 'Es una regla práctica a simple vista, no una magnitud calculada.' : 'É uma regra prática a olho nu, não uma magnitude calculada.');
            if (info.sky === 'evening' && info.sep > 90) return (es ? 'Está ' : 'Está ') + info.sep.toFixed(0) + '° ' + (es ? 'al este del Sol, ya sobre el horizonte al atardecer y se pone unas ' : 'a leste do Sol, já acima do horizonte ao anoitecer e se põe cerca de ') + hours + (es ? ' horas después. ' : ' horas depois. ') + suffix;
            if (info.sky === 'evening') return (es ? 'Busca hacia el oeste tras la puesta de sol. Está ' : 'Procure a oeste após o pôr do sol. Está ') + info.sep.toFixed(0) + '° ' + (es ? 'al este del Sol y se pone unas ' : 'a leste do Sol e se põe cerca de ') + hours + (es ? ' horas después. ' : ' horas depois. ') + suffix;
            if (info.sep > 90) return (es ? 'Está ' : 'Está ') + info.sep.toFixed(0) + '° ' + (es ? 'al oeste del Sol, sale unas ' : 'a oeste do Sol, nasce cerca de ') + hours + (es ? ' horas antes del amanecer y sigue visible al alba. ' : ' horas antes do amanhecer e continua visível ao amanhecer. ') + suffix;
            return (es ? 'Busca hacia el este antes del amanecer. Está ' : 'Procure a leste antes do amanhecer. Está ') + info.sep.toFixed(0) + '° ' + (es ? 'al oeste del Sol y sale unas ' : 'a oeste do Sol e nasce cerca de ') + hours + (es ? ' horas antes. ' : ' horas antes. ') + suffix;
        }
        if (zh()) {
            place = '小时数按天空每小时转过 15° 估算，忽略了你的纬度和黄赤交角，因此真实时刻取决于观测地点。';
            if (info.sep < GLARE_DEG) return '它距太阳仅 ' + info.sep.toFixed(0) + '°，位于本页采用的 ' + GLARE_DEG + '° 强光范围内。这是肉眼观测经验规则，并非计算出的星等。';
            if (info.sky === 'evening' && info.sep > 90) return '它位于太阳东侧 ' + info.sep.toFixed(0) + '°，日落时已经升起，约在 ' + hours + ' 小时后落下。' + place;
            if (info.sky === 'evening') return '日落后向西方寻找。它位于太阳东侧 ' + info.sep.toFixed(0) + '°，约在太阳落下 ' + hours + ' 小时后落下。' + place;
            if (info.sep > 90) return '它位于太阳西侧 ' + info.sep.toFixed(0) + '°，约在日出前 ' + hours + ' 小时升起，黎明时仍在天空中。' + place;
            return '日出前向东方寻找。它位于太阳西侧 ' + info.sep.toFixed(0) + '°，约提前 ' + hours + ' 小时升起。' + place;
        }
        if (info.sep < GLARE_DEG) {
            return 'It is only ' + info.sep.toFixed(0) + '° from the Sun, inside the ' + GLARE_DEG + '° glare limit used on this page. That is a naked-eye rule of thumb, not a computed magnitude.';
        }
        if (info.sky === 'evening' && info.sep > 90) {
            return 'It is ' + info.sep.toFixed(0) + '° east of the Sun, so it is already up by sunset and sets roughly ' + hours + ' hours later. ' + place;
        }
        if (info.sky === 'evening') {
            return 'Look toward the west after sunset. It is ' + info.sep.toFixed(0) + '° east of the Sun and sets roughly ' + hours + ' hours after the Sun. ' + place;
        }
        if (info.sep > 90) {
            return 'It is ' + info.sep.toFixed(0) + '° west of the Sun, so it rises roughly ' + hours + ' hours before sunrise and is still up at dawn. ' + place;
        }
        return 'Look toward the east before sunrise. It is ' + info.sep.toFixed(0) + '° west of the Sun and rises roughly ' + hours + ' hours earlier. ' + place;
    }

    function renderDistance(sky) {
        var clock = document.getElementById('sky-clock');
        var body = document.getElementById('distance-body');
        if (!clock || !body) return;
        var now = new Date();
        var jd = sky.julianDate(now);
        clock.textContent = clockLine(sky, now);
        clear(body);
        BODIES.forEach(function (item) {
            var move = sky.motion(item.name, jd);
            var next = sky.nextClosest(item.name, jd);
            var row = document.createElement('tr');
            var nameCell = document.createElement('td');
            nameCell.setAttribute('data-label', tr('Body', '天体'));
            nameCell.appendChild(anchor(DISTANCE_PAGE[item.name] || item.href, nameOf(item.name)));
            nameCell.appendChild(document.createElement('br'));
            var live = sky.PLANET_ORDER.includes(item.name);
            var viewLink = live
                ? anchor('/?focus=' + item.name + '&date=now', tr('3D now', '当前位置'))
                : anchor(item.href, tr('3D view', '三维视图'));
            viewLink.setAttribute('aria-label', live
                ? tr('View ' + item.name + ' now in 3D', '在三维太阳系中查看' + nameOf(item.name) + '的当前位置')
                : tr('View ' + item.name + ' in 3D', '查看三维' + nameOf(item.name)));
            viewLink.className = 'muted';
            nameCell.appendChild(viewLink);
            row.appendChild(nameCell);

            var distCell = document.createElement('td');
            distCell.setAttribute('data-label', tr('Distance from Earth', '与地球的距离'));
            distCell.appendChild(el('strong', null, valueOf(sky.formatKm(move.distKm, item.name, zh()))));
            distCell.appendChild(document.createElement('br'));
            distCell.appendChild(el('span', 'muted', valueOf(sky.formatAU(move.distKm))));
            distCell.appendChild(document.createElement('br'));
            distCell.appendChild(el('span', 'muted', (item.name === 'Pluto' ? tr('Approximate fit, allow ', '近似拟合，误差 ') : tr('Nominal error ', '名义误差 ')) + errorOf(sky, item.name)));
            row.appendChild(distCell);

            var lightCell = el('td', null, valueOf(sky.formatLight(move.lightSeconds)));
            lightCell.setAttribute('data-label', tr('Light-time', '光行时'));
            row.appendChild(lightCell);

            var motionCell = document.createElement('td');
            motionCell.setAttribute('data-label', tr('Motion', '运动状态'));
            motionCell.appendChild(el('strong', null, move.approaching ? tr('Approaching', '正在接近') : tr('Receding', '正在远离')));
            motionCell.appendChild(document.createElement('br'));
            motionCell.appendChild(el('span', 'muted', valueOf(sky.formatSpeed(move.kms))));
            row.appendChild(motionCell);

            var nextCell = document.createElement('td');
            nextCell.setAttribute('data-label', tr('Next closest', '下次最近'));
            if (next) {
                nextCell.appendChild(el('strong', null, utc(sky, next.date)));
                nextCell.appendChild(document.createElement('br'));
                nextCell.appendChild(el('span', 'muted', tr(item.closest, item.closest === 'Next perihelion' ? '下次近日点' : item.closest === 'Next perigee' ? '下次近地点' : '下次最近') + ' · ' + valueOf(sky.formatAU(next.distKm))));
            } else {
                nextCell.textContent = '—';
            }
            row.appendChild(nextCell);
            body.appendChild(row);
        });
    }

    function renderCard(sky, jd, name, extra) {
        var info = sky.planetElongation(name, jd);
        var card = el('article', 'vis-card');
        var head = el('div', 'vis-head');
        var body = BODIES.filter(function (item) { return item.name === name; })[0];
        head.appendChild(anchor(body ? body.href : '/', nameOf(name)));
        var pill = el('span', 'pill pill-' + (info.sep < GLARE_DEG ? 'glare' : info.sky), skyLabel(info));
        head.appendChild(pill);
        card.appendChild(head);
        card.appendChild(el('p', null, skyDetail(info)));
        if (extra) card.appendChild(el('p', null, (zh() || latin()) ? findingOf(name) : extra));
        var meta = el('p', 'muted', info.sep.toFixed(0) + '° ' + tr('elongation from the Sun', '距太阳的距角'));
        card.appendChild(meta);
        return card;
    }

    function renderVisible(sky) {
        var clock = document.getElementById('sky-clock');
        var list = document.getElementById('visible-list');
        var faint = document.getElementById('faint-list');
        if (!clock || !list || !faint) return;
        var now = new Date();
        var jd = sky.julianDate(now);
        clock.textContent = clockLine(sky, now);
        clear(list);
        clear(faint);
        sky.NAKED_EYE.forEach(function (name) {
            var info = sky.planetElongation(name, jd);
            var card = renderCard(sky, jd, name, info.finding);
            list.appendChild(card);
        });
        faint.appendChild(renderCard(
            sky,
            jd,
            'Uranus',
            'Uranus is at the limit of naked-eye vision and usually needs a dark sky. This row is context, not a promise you can see it.'
        ));
        faint.appendChild(renderCard(
            sky,
            jd,
            'Neptune',
            'Neptune is too faint for the naked eye. It needs binoculars or a telescope. The elongation uses the same approximate model.'
        ));
    }

    function drawMoon(canvas, illum, waxing) {
        var css = 220;
        var dpr = Math.min(window.devicePixelRatio || 1, 2);
        var size = Math.round(css * dpr);
        canvas.width = size;
        canvas.height = size;
        canvas.style.width = css + 'px';
        canvas.style.height = css + 'px';
        var ctx = canvas.getContext('2d');
        var image = ctx.createImageData(size, size);
        var data = image.data;
        var cx = (size - 1) / 2;
        var cy = (size - 1) / 2;
        var r = size * 0.39;
        var cosI = 2 * illum - 1;
        var y, x, dx, dy, s, limit, lit, disc, edge, idx, shade;
        for (y = 0; y < size; y++) {
            dy = y - cy;
            for (x = 0; x < size; x++) {
                dx = x - cx;
                disc = dx * dx + dy * dy;
                idx = (y * size + x) * 4;
                if (disc > (r + 1.2) * (r + 1.2)) continue;
                if (disc > r * r) {
                    data[idx] = 40;
                    data[idx + 1] = 34;
                    data[idx + 2] = 22;
                    data[idx + 3] = 180;
                    continue;
                }
                s = Math.sqrt(Math.max(0, r * r - dy * dy));
                limit = (waxing ? -cosI : cosI) * s;
                // A 1% crescent is only a pixel or two wide. Keep a hairline
                // visible; the percentage next to the drawing stays exact.
                if (illum > 0.004 && illum < 0.08) {
                    limit += waxing ? -2.2 : 2.2;
                }
                lit = waxing ? dx >= limit - 0.5 : dx <= limit + 0.5;
                edge = 1 - Math.max(0, (Math.sqrt(disc) - (r - 1.4)) / 1.4);
                shade = lit ? 1 : 0;
                data[idx] = shade ? 243 : 18;
                data[idx + 1] = shade ? 239 : 22;
                data[idx + 2] = shade ? 226 : 32;
                data[idx + 3] = Math.round(255 * Math.max(0, Math.min(1, edge)));
            }
        }
        ctx.putImageData(image, 0, 0);
    }

    function addFact(list, term, value) {
        list.appendChild(el('dt', null, term));
        list.appendChild(el('dd', null, value));
    }

    function renderMoon(sky) {
        var clock = document.getElementById('sky-clock');
        var nameEl = document.getElementById('moon-name');
        var facts = document.getElementById('moon-facts');
        var canvas = document.getElementById('moon-canvas');
        var caption = document.getElementById('moon-caption');
        var cal = document.getElementById('phase-body');
        if (!clock || !nameEl || !facts || !cal) return;
        var now = new Date();
        var jd = sky.julianDate(now);
        var state = sky.moonState(jd);
        var age = sky.moonAgeDays(jd);
        var move = sky.motion('Moon', jd);
        var days = Math.floor(age);
        var hours = Math.round((age - days) * 24);
        if (hours === 24) { days += 1; hours = 0; }
        var ageLabel = zh() ? days + ' 天 ' + hours + ' 小时（新月以来）' : extended() ? localized(days + ' ngày ' + hours + ' giờ kể từ trăng mới',days + ' j ' + hours + ' h depuis la nouvelle lune') : latin() ? (language() === 'es' ? days + ' d ' + hours + ' h desde la luna nueva' : days + ' d ' + hours + ' h desde a lua nova') : days + 'd ' + hours + 'h since new moon';
        if (state.elong >= 350) {
            var hoursUntil = Math.round((360 - state.elong) / 12.1908 * 24);
            ageLabel = zh()
                ? (hoursUntil <= 1 ? '一小时内新月' : '约 ' + hoursUntil + ' 小时后新月')
                : extended() ? (hoursUntil <= 1 ? localized('Trăng mới trong vòng một giờ','Nouvelle lune dans moins d’une heure') : localized('Trăng mới sau khoảng ' + hoursUntil + ' giờ','Nouvelle lune dans environ ' + hoursUntil + ' h')) : latin() ? (language() === 'es' ? (hoursUntil <= 1 ? 'Luna nueva en una hora' : 'Luna nueva en unas ' + hoursUntil + ' h') : (hoursUntil <= 1 ? 'Lua nova em uma hora' : 'Lua nova em cerca de ' + hoursUntil + ' h'))
                : (hoursUntil <= 1 ? 'New moon within the hour' : 'New moon in about ' + hoursUntil + ' h');
        }
        clock.textContent = clockLine(sky, now);
        nameEl.textContent = phaseOf(state.name);
        if (canvas) drawMoon(canvas, state.illum, state.waxing);
        if (caption) {
            caption.textContent = zh()
                ? phaseOf(state.name) + '，受光 ' + (state.illum * 100).toFixed(1) + '%。'
                    + (state.waxing ? '盈月：这幅北半球视角图中右侧受光。' : '亏月：这幅北半球视角图中左侧受光。')
                : extended() ? phaseOf(state.name) + ' · ' + localNumbers((state.illum * 100).toFixed(1)) + localized('% được chiếu sáng. ',' % éclairés. ')
                    + (state.waxing ? localized('Trăng lớn dần, bên phải sáng khi nhìn từ Bắc bán cầu.', 'Lune croissante, côté droit éclairé dans cette vue de l’hémisphère nord.')
                        : localized('Trăng khuyết dần, bên trái sáng khi nhìn từ Bắc bán cầu.', 'Lune décroissante, côté gauche éclairé dans cette vue de l’hémisphère nord.'))
                 : latin() ? phaseOf(state.name) + ', ' + localNumbers((state.illum * 100).toFixed(1)) + '% ' + (language() === 'es' ? 'iluminada. ' : 'iluminada. ') + (state.waxing ? (language() === 'es' ? 'Creciente: el lado derecho está iluminado en este dibujo del hemisferio norte.' : 'Crescente: o lado direito está iluminado neste desenho do hemisfério norte.') : (language() === 'es' ? 'Menguante: el lado izquierdo está iluminado en este dibujo del hemisferio norte.' : 'Minguante: o lado esquerdo está iluminado neste desenho do hemisfério norte.'))
                : state.name + ', ' + (state.illum * 100).toFixed(1) + '% lit. '
                    + (state.waxing ? 'Waxing: the right side is lit in this northern-hemisphere drawing.' : 'Waning: the left side is lit in this northern-hemisphere drawing.');
        }
        clear(facts);
        addFact(facts, tr('Illumination', '受光比例'), localNumbers((state.illum * 100).toFixed(1)) + '%');
        addFact(facts, tr('Age', '月龄'), ageLabel);
        addFact(facts, tr('Distance', '距离'), valueOf(sky.formatKm(state.distKm, 'Moon', zh())) + ' (' + valueOf(sky.formatAU(state.distKm)) + ')');
        addFact(facts, tr('Light-time', '光行时'), valueOf(sky.formatLight(move.lightSeconds)));
        addFact(facts, tr('Motion', '运动状态'), (move.approaching ? tr('Approaching', '正在接近') : tr('Receding', '正在远离')) + (zh() ? '，速度 ' : extended() ? localized(', tốc độ ', ', vitesse ') : latin() ? (language() === 'es' ? ', velocidad ' : ', velocidade ') : ' at ') + valueOf(sky.formatSpeed(move.kms)));
        clear(cal);
        sky.upcomingPhases(jd, 4).forEach(function (event) {
            var row = document.createElement('tr');
            row.appendChild(el('td', null, phaseOf(event.name)));
            row.appendChild(el('td', null, utc(sky, event.date)));
            cal.appendChild(row);
        });
    }

    function byName(name) {
        for (var i = 0; i < DIAMETERS.length; i++) {
            if (DIAMETERS[i].name === name) return DIAMETERS[i];
        }
        return DIAMETERS[0];
    }

    function renderPair() {
        var aSel = document.getElementById('size-a');
        var bSel = document.getElementById('size-b');
        var stage = document.getElementById('pair-stage');
        var readout = document.getElementById('pair-readout');
        if (!aSel || !bSel || !stage || !readout) return;
        var a = byName(aSel.value);
        var b = byName(bSel.value);
        var maxKm = Math.max(a.km, b.km);
        document.querySelectorAll('[data-pair]').forEach(function (button) {
            button.setAttribute('aria-pressed', String(button.dataset.pair === a.name + ',' + b.name));
        });
        clear(stage);
        [a, b].forEach(function (planet) {
            var col = el('figure', 'planet-orb');
            var texture = planet.name === 'Earth' ? 'earth_daymap'
                : planet.name === 'Venus' ? 'venus_atmosphere' : planet.name.toLowerCase();
            var disc = el('span', 'disc');
            disc.style.width = 100 * planet.km / maxKm + '%';
            disc.style.backgroundColor = planet.color;
            if (!navigator.connection?.saveData) {
                disc.style.backgroundImage = 'url("/textures/overview/2k_' + texture + '.webp")';
            }
            col.appendChild(disc);
            var cap = el('figcaption');
            cap.appendChild(anchor(planet.href, nameOf(planet.name)));
            cap.appendChild(document.createElement('br'));
            cap.appendChild(document.createTextNode(valueOf(planet.km.toLocaleString('en-US') + ' km')));
            col.appendChild(cap);
            stage.appendChild(col);
        });
        if (a.name === b.name) {
            readout.textContent = zh()
                ? nameOf(a.name) + '与自身比较。请选择两颗不同的行星。'
                : extended() ? localized('Bạn đã chọn ' + nameOf(a.name) + ' hai lần. Hãy chọn hai hành tinh khác nhau.', nameOf(a.name) + ' a été sélectionnée deux fois. Choisissez deux planètes différentes.') : latin() ? (language() === 'es' ? nameOf(a.name) + ' comparado consigo mismo. Elige dos planetas diferentes.' : nameOf(a.name) + ' comparado consigo mesmo. Escolha dois planetas diferentes.')
                : a.name + ' compared with itself. Pick two different planets.';
            return;
        }
        var bigger = a.km >= b.km ? a : b;
        var smaller = a.km >= b.km ? b : a;
        var ratio = bigger.km / smaller.km;
        readout.textContent = zh()
            ? nameOf(bigger.name) + '的宽度是' + nameOf(smaller.name) + '的 ' + ratio.toFixed(2) + ' 倍（赤道直径）。圆形按此比例绘制，不包含光环。'
            : extended() ? localized('Đường kính xích đạo của ' + nameOf(bigger.name) + ' gấp ' + localNumbers(ratio.toFixed(2)) + ' lần đường kính của ' + nameOf(smaller.name) + '. Các hình tròn dùng tỉ lệ này và bỏ qua vành đai.',
                'Rapport des diamètres équatoriaux (' + nameOf(bigger.name) + ' / ' + nameOf(smaller.name) + ') = ' + localNumbers(ratio.toFixed(2)) + '. Les disques respectent ce rapport, sans les anneaux.')
             : latin() ? (language() === 'es' ? nameOf(bigger.name) + ' es ' + localNumbers(ratio.toFixed(2)) + ' veces más ancho que ' + nameOf(smaller.name) + ' (diámetro ecuatorial). Los círculos usan esa proporción y no incluyen anillos.' : nameOf(bigger.name) + ' é ' + localNumbers(ratio.toFixed(2)) + ' vezes mais largo que ' + nameOf(smaller.name) + ' (diâmetro equatorial). Os círculos usam essa proporção e não incluem anéis.')
            : bigger.name + ' is ' + ratio.toFixed(2) + '× as wide as ' + smaller.name
                + ' (equatorial diameter). The circles use that ratio and leave out rings.';
    }

    function renderSizes() {
        var aSel = document.getElementById('size-a');
        var bSel = document.getElementById('size-b');
        if (!aSel || !bSel) return;
        if (!aSel.options.length) {
            DIAMETERS.forEach(function (planet) {
                aSel.appendChild(new Option(nameOf(planet.name), planet.name));
                bSel.appendChild(new Option(nameOf(planet.name), planet.name));
            });
            aSel.value = 'Jupiter';
            bSel.value = 'Saturn';
        }
        DIAMETERS.forEach(function (planet, index) {
            if (aSel.options[index]) aSel.options[index].textContent = nameOf(planet.name);
            if (bSel.options[index]) bSel.options[index].textContent = nameOf(planet.name);
        });
        renderPair();
        if (aSel.getAttribute('data-bound') === 'yes') return;
        aSel.setAttribute('data-bound', 'yes');
        function compare() {
            renderPair();
            window.SiteAnalytics?.trackOnce?.('size-compare','planet_compare', {
                first_planet:aSel.value, second_planet:bSel.value
            });
        }
        aSel.addEventListener('change', compare);
        bSel.addEventListener('change', compare);
        document.querySelectorAll('[data-pair]').forEach(function (button) {
            button.addEventListener('click', function () {
                var parts = button.getAttribute('data-pair').split(',');
                aSel.value = parts[0];
                bSel.value = parts[1];
                compare();
            });
        });
    }

    function formatUtcSeconds(date) {
        if (zh()) return date.toISOString().slice(0,19).replace('T', ' ') + ' UTC';
        var text = new Intl.DateTimeFormat(language() === 'es' ? 'es-ES' : language() === 'pt' ? 'pt-BR' : extended() ? language() : 'en-GB', {
            timeZone: 'UTC',
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
            hourCycle: 'h23'
        }).format(date);
        return text.replace(',', '') + ' UTC';
    }

    // A minimum is expensive to search and its displayed time has minute
    // precision. Refresh once a minute, at the event or on a clock jump.
    var closestCache;
    function upcoming(sky, name, jd) {
        if (!closestCache || closestCache.name !== name || jd < closestCache.start ||
            jd - closestCache.start >= 1 / 1440 ||
            (closestCache.event && jd >= closestCache.event.jd)) {
            closestCache = { name: name, start: jd, event: sky.nextClosest(name, jd) };
        }
        return closestCache.event;
    }

    function renderBodyDistance(sky) {
        var name = document.body.getAttribute('data-body');
        var figure = document.getElementById('dist-km');
        var miles = document.getElementById('dist-mi');
        var au = document.getElementById('dist-au');
        var light = document.getElementById('dist-light');
        var motionEl = document.getElementById('dist-motion');
        var nextEl = document.getElementById('dist-next');
        var clock = document.getElementById('sky-clock');
        if (!name || !figure || !miles || !au || !light || !motionEl || !clock) return;
        var now = new Date();
        var jd = sky.julianDate(now);
        var move = sky.motion(name, jd);
        figure.textContent = valueOf(sky.formatKm(move.distKm, name, zh()));
        var range = document.getElementById('venus-range');
        if (range && name === 'Venus') {
            // Reference extrema in the NASA Venus Fact Sheet, not orbital phase.
            var min = 38200000, max = 261000000;
            var part = Math.min(1, Math.max(0, (move.distKm - min) / (max - min)));
            range.style.setProperty('--position', (part * 100).toFixed(3) + '%');
            if (range.dataset.lang !== language()) {
                range.dataset.lang = language();
                range.children[1].textContent = valueOf(sky.formatKm(min, name, zh()));
                range.children[2].textContent = valueOf(sky.formatKm(max, name, zh()));
            }
            range.hidden = false;
        }
        miles.textContent = valueOf(sky.formatMiles(move.distKm, name, zh()));
        au.textContent = valueOf(sky.formatAU(move.distKm));
        light.textContent = valueOf(sky.formatLight(move.lightSeconds));
        motionEl.textContent = (move.approaching ? tr('Approaching', '正在接近') : tr('Receding', '正在远离')) + ' · ' + valueOf(sky.formatSpeed(move.kms));
        if (nextEl) {
            var next = upcoming(sky, name, jd);
            nextEl.textContent = next
                ? utc(sky, next.date) + ' · ' + valueOf(sky.formatKm(next.distKm, name, zh()))
                : tr('No minimum in the search window', '搜索时间范围内没有局部最小值');
        }
        clock.textContent = zh()
            ? '浏览器已更新至 ' + formatUtcSeconds(now) + '。设备本地时间为 ' + localZh.format(now) + '。如果设备时钟不准，数据也会按相同幅度偏移。'
            : extended() ? clockLine(sky,now) : latin() ? (language() === 'es' ? 'Actualizado en tu navegador para ' + formatUtcSeconds(now) + '. Tu dispositivo indica ' + localClock(sky, now) + '. Si ese reloj está equivocado, estas cifras tienen el mismo error.' : 'Atualizado no navegador para ' + formatUtcSeconds(now) + '. Seu dispositivo marca ' + localClock(sky, now) + '. Se esse relógio estiver errado, estes valores terão o mesmo erro.')
            : 'Updated in your browser for ' + formatUtcSeconds(now)
                + '. Your device reads ' + sky.formatLocal(now)
                + '. If that clock is wrong, these figures are wrong by the same amount.';
    }

    function renderGiants(sky) {
        var slot = document.getElementById('giants-now');
        if (!slot) return;
        var now = new Date();
        var jd = sky.julianDate(now);
        clear(slot);
        slot.appendChild(document.createTextNode(zh()
            ? '同一浏览器模型在 ' + utc(sky,now) + ' 的结果：'
            : extended() ? localized('Kết quả từ cùng mô hình lúc ', 'Résultat du même modèle dans le navigateur le ') + utc(sky,now) + ' · ' : latin() ? (language() === 'es' ? 'Resultado del mismo modelo del navegador a las ' : 'Resultado do mesmo modelo no navegador às ') + utc(sky,now) + ': '
            : 'From the same in-browser model, at ' + sky.formatUtc(now) + ': '));
        ['Jupiter', 'Saturn', 'Uranus', 'Neptune'].forEach(function (name, index) {
            if (index) slot.appendChild(document.createTextNode('; '));
            var move = sky.motion(name, jd);
            slot.appendChild(anchor('/' + name.toLowerCase() + '.html', nameOf(name)));
            slot.appendChild(document.createTextNode(' ' + valueOf(sky.formatKm(move.distKm, name, zh()))));
        });
        slot.appendChild(document.createTextNode(zh() ? '。' : latin() ? (language() === 'es' ? '. ' : '. ') : '. '));
        slot.appendChild(anchor('/distance/', tr('Full distance table', '完整距离表')));
        if (!zh()) slot.appendChild(document.createTextNode('.'));
    }

    function tick() {
        var sky = window.SkyEphemeris;
        var kind = pageKind();
        if (kind === 'sizes') {
            renderSizes();
            return;
        }
        if (!sky) return;
        if (kind === 'distance') renderDistance(sky);
        else if (kind === 'body-distance') renderBodyDistance(sky);
        else if (kind === 'visible') renderVisible(sky);
        else if (kind === 'moon') renderMoon(sky);
        else if (kind === 'giants') renderGiants(sky);
    }

    document.addEventListener('DOMContentLoaded', function () {
        tick();
        var kind = pageKind();
        if (kind === 'sizes' || kind === 'giants') return;
        window.setInterval(function () { if (!document.hidden) tick(); }, kind === 'body-distance' ? 1000 : 60000);
        document.addEventListener('visibilitychange', function () { if (!document.hidden) tick(); });
    });
    window.addEventListener('aux-language-change', function () {
        tick();
    });
})();
