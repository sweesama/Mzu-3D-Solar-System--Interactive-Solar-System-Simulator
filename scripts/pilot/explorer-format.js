SiteLanguage.extend({}, function explorerMessage(s, lang) {
    const pick = (vi,fr) => lang === 'vi' ? vi : fr;
    const tr = value => SiteLanguage.t(value,lang);
    const num = n => n.replace(/,(?=\d{3}\b)/g,' ').replace('.',',');
    const distance = n => num(n).replace('million',pick('triệu','millions de'));
    const years = pick(' năm',' ans');
    const ly = pick(' năm ánh sáng',' a.l.');
    let m;
    if ((m = s.match(/^Generating (.+)…$/))) return pick('Đang tạo ', 'Création · ') + tr(m[1]) + '…';
    if (s.startsWith('Creating asteroids (')) return s.replace('Creating asteroids',pick('Đang tạo tiểu hành tinh','Création des astéroïdes'));
    if ((m = s.match(/^Auto selected (.+)$/))) return pick('Tự động','Auto') + ' · ' + tr(m[1]);
    if ((m = s.match(/^(Low|Balanced|High)( selected|, adjusted for smoothness)$/))) return tr(m[1]) + (s.endsWith('selected') ? '' : pick(' · đã điều chỉnh',' · ajustée'));
    if (s.startsWith('Auto quality reduced')) return pick('Đã điều chỉnh chất lượng để chuyển động mượt hơn.','Qualité ajustée pour améliorer la fluidité.');
    if (s.startsWith('Earth year ≈')) return s.replace('Earth year',pick('Năm Trái Đất','Année terrestre'));
    if (s.startsWith('Live ')) return pick('Hiện tại ', 'En direct ') + s.slice(5);
    if (s.startsWith('Time left ')) return tr('Time left') + s.slice(9);
    if (s.startsWith('Route ≈ ')) return pick('Lộ trình ≈ ', 'Trajet ≈ ') + distance(s.slice(8));
    if (s.startsWith('Distance from Earth ≈ ')) return pick('Cách Trái Đất ≈ ','Distance à la Terre ≈ ') + distance(s.slice(22));
    if ((m = s.match(/^Stop (\d+) of (\d+)$/))) return pick('Điểm dừng ','Étape ') + m[1] + ' / ' + m[2];
    if ((m = s.match(/^Welcome back · Continue on (?:the )?(.+) →$/))) return pick('Tiếp tục · ','Continuer · ') + tr(m[1]) + ' →';
    if (s.startsWith('Simulated asteroid ')) return pick('Tiểu hành tinh mô phỏng ','Astéroïde simulé ') + s.split(' ').pop();
    if ((m = s.match(/^Orbit about (.+) \(semi-major axis\): (.+)$/))) return pick('Bán trục lớn quanh ', 'Demi-grand axe autour de ') + tr(m[1]) + ' · ' + num(m[2]);
    if ((m = s.match(/^(Mean radius \(km\)|Radius \(Earth=1\)|Orbital semi-major axis \(AU\)|Orbit \(visual units\)|Orbital eccentricity): (.+)$/))) return tr(m[1]+':') + ' ' + num(tr(m[2]));
    if (s.startsWith('Sunlight to ') || s.startsWith('Light from ')) {
        return s.replace(/Sunlight to (.+?) orbit: ~/g, (_, name) => pick('Ánh nắng đến quỹ đạo của ','Lumière solaire vers l’orbite de ') + tr(name) + ' ≈ ')
            .replace(/Light from (.+?) to (.+?): ~/g, (_, from, to) => pick('Ánh sáng từ ','Lumière de ') + tr(from) + pick(' đến ',' vers ') + tr(to) + ' ≈ ')
            .replace(/\bsec\b/g, 's').replace(/\bhr\b/g,'h').replace(/(\d)\.(\d)/g,'$1,$2');
    }
    if ((m = s.match(/^(Solar System|Deep Space) · (.+)$/))) return tr(m[1]) + ' · ' + tr(m[2]);
    if (s.startsWith('Constellation: ')) return tr('Constellation') + ' · ' + tr(s.slice(15));
    if (s.endsWith(' · Official IAU sky region')) return tr(s.split(' · ')[0]) + ' · ' + tr('Official IAU sky region');
    if (s.startsWith('Constellation · ')) return tr('Constellation');
    if ((m = s.match(/^(.*?)(?:In (.+?) · )?Mag (-?[\d.]+)$/))) return m[1] + (m[2] ? pick('Trong ','Dans ') + tr(m[2]) + ' · ' : '') + pick('Cấp sao ','Mag ') + num(m[3]);
    if ((m = s.match(/^Surface ~(.+?) K .*Diameter (.+) Sun$/))) return pick('Bề mặt ~','Surface ~') + num(m[1]) + ' K (' + tr('Sun') + ' 5 772 K) · ' + pick('Đường kính ','Diamètre ') + num(m[2]) + pick(' Mặt Trời',' celui du Soleil');
    if ((m = s.match(/^(.+) · (~?[\d.]+×)$/))) return tr(m[1]) + ' · ' + num(m[2]);
    if (s.startsWith('Brightest stars here: ')) {
        const stars = s.slice(22).split('. Stars in')[0].replace(/([^,]+?) \(([\d.]+) ly\)/g, (_, star, d) => tr(star) + ' (' + num(d) + ly + ')');
        return pick('Các sao sáng nhất · ', 'Étoiles les plus brillantes · ') + stars + pick('. Nhìn từ Trái Đất, chúng có vẻ gần nhau nhưng khoảng cách thực rất khác nhau.','. Ces étoiles semblent proches depuis la Terre, mais leurs distances sont très différentes.');
    }
    if ((m = s.match(/^(.+) · (.+) ly$/))) return tr(m[1]) + ' · ' + num(m[2]) + ly;
    if ((m = s.match(/^The light reaching Earth today set out around (\d+) (CE|BCE)\.$/))) {
        const era = m[2] === 'BCE' ? pick(' TCN.',' av. J.-C.') : pick(' SCN.',' apr. J.-C.');
        return pick('Ánh sáng đến Trái Đất hôm nay đã khởi hành khoảng năm ','La lumière reçue aujourd’hui sur Terre est partie vers l’an ') + m[1] + era;
    }
    if (s.endsWith(' light-years')) return num(s.split(' ')[0]) + pick(' năm ánh sáng',' années-lumière');
    if (s.endsWith(' yr')) return num(s.split(' ')[0]) + years;
    if (s.endsWith(' hr')) return num(s.split(' ')[0]) + ' h';
    if (s.endsWith(' at light speed')) return distance(s.split(' at ')[0]).replace(/ (years|yr)/,years).replace(' mo',pick(' tháng',' mois')) + pick(' ở tốc độ ánh sáng',' à la vitesse de la lumière');
    if ((m = s.match(/(?:this star |roughly |left ~ ?|for ~|left )([\d.,]+)( million)? years ago?/)) || (m = s.match(/for ~([\d.,]+) years/))) {
        const n = num(m[1]) + (m[2] ? pick(' triệu',' millions d’') : '');
        const age = pick('Ánh sáng này khởi hành cách đây khoảng ','Cette lumière est partie il y a environ ') + n + (m[2] && lang === 'fr' ? 'années' : years);
        if (s.includes('sunlight')) return age + pick('. Ánh sáng Mặt Trời chỉ mất 8,3 phút để đến Trái Đất.','. La lumière du Soleil met seulement 8,3 minutes à atteindre la Terre.');
        if (s.includes('stone tools')) return age + pick(', khi tổ tiên loài người chế tác công cụ đá.',', quand les premiers hominines taillaient la pierre.');
        if (s.includes('modern humans')) return age + pick(', khi người hiện đại lan rộng trên Trái Đất.',', quand les humains modernes se répandaient sur Terre.');
        return age + '.';
    }
    if ((m = s.match(/^Could not find (.+) in this scene\.$/))) return pick('Không tìm thấy trong cảnh này · ','Objet absent de cette scène · ') + tr(m[1]);
    return null;
});
