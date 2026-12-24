'use strict';
// Run after generate_seo_pages.cjs. No browser, network, or external packages required.
// Use the same fields as SiteLanguage.bind; retain English for in-place switching.
const fs=require('node:fs'), vm=require('node:vm'), path=require('node:path');
const site='https://www.3dsolarsystem.net/';
const root=path.resolve(__dirname,'..');
const read=file=>fs.readFileSync(path.join(root,file),'utf8').replace(/\r\n/g,'\n');
const pages=['index','mercury','venus','earth','mars','jupiter','saturn','uranus','neptune','classroom'];
const editions=[
    {tag:'zh-CN',lang:'zh',dir:'zh-cn',home:'太阳系模拟器 · 互动三维太阳系',lesson:'太阳系互动课堂 · 四个实验与三节短课',
     description:'在线探索太阳和八大行星，调节时间和比例，按日期查看行星位置。还可以漫步月球、体验引力沙盒和科学实验。免费使用，无需下载或注册。',
     alt:'太阳和沿轨道运行的八大行星', planet:n=>n+'三维模型 · 自由旋转、查看轨道和行星资料',search:'搜索',browser:'支持 WebGL 的浏览器'},
    {tag:'pt-BR',lang:'pt',dir:'pt-br',home:'Simulador do Sistema Solar em 3D interativo',lesson:'Sistema Solar em sala de aula | Quatro experimentos e três aulas',
     description:'Explore o Sol e os oito planetas em 3D. Mude a escala, avance no tempo e teste a gravidade com experimentos grátis no navegador, sem cadastro nem instalação.',
     alt:'O Sol e os oito planetas em suas órbitas',planet:n=>n+' em 3D | Modelo interativo, órbita e curiosidades',search:'Pesquisar',browser:'Navegador com WebGL'},
    {tag:'es',lang:'es',dir:'es',home:'Simulador del sistema solar en 3D interactivo',lesson:'El sistema solar en clase | Cuatro experimentos y tres lecciones',
     description:'Explora el Sol y los ocho planetas en 3D. Cambia la escala, avanza en el tiempo y experimenta con la gravedad en tu navegador, sin descargas ni registro.',
     alt:'El Sol y los ocho planetas en sus órbitas',planet:n=>n+' en 3D | Modelo interactivo, órbita y datos',search:'Buscar',browser:'Navegador con WebGL'},
    {tag:'vi',lang:'vi',dir:'vi',home:'Mô phỏng Hệ Mặt Trời 3D tương tác',lesson:'Hệ Mặt Trời trong lớp học | Bốn thí nghiệm và ba bài học',
     description:'Khám phá Mặt Trời và tám hành tinh trong không gian 3D. Thay đổi tỉ lệ, chọn ngày và thử nghiệm với lực hấp dẫn ngay trong trình duyệt, miễn phí và không cần đăng ký.',
     alt:'Mặt Trời và tám hành tinh trên quỹ đạo',planet:n=>n+' 3D | Mô hình tương tác, quỹ đạo và thông tin',search:'Tìm kiếm',browser:'Trình duyệt hỗ trợ WebGL'},
    {tag:'fr',lang:'fr',dir:'fr',home:'Simulateur du Système solaire en 3D interactive',lesson:'Le Système solaire en classe | Quatre expériences et trois leçons',
     description:'Explorez le Soleil et les huit planètes en 3D. Changez d’échelle, choisissez une date et testez la gravité dans votre navigateur, gratuitement et sans inscription.',
     alt:'Le Soleil et les huit planètes sur leurs orbites',planet:n=>n+' en 3D | Modèle interactif, orbite et caractéristiques',search:'Rechercher',browser:'Navigateur compatible WebGL'}
];
const names={Mercury:'水星',Venus:'金星',Earth:'地球',Mars:'火星',Jupiter:'木星',Saturn:'土星',Uranus:'天王星',Neptune:'海王星'};
const escape=s=>s.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const decode=s=>s.replaceAll('&quot;','"').replaceAll('&#39;',"'").replaceAll('&#x27;',"'").replaceAll('&lt;','<').replaceAll('&gt;','>').replaceAll('&amp;','&');
const dictionaries=new Map();
function languageKit(classroom) {
    if(dictionaries.has(classroom)) return dictionaries.get(classroom);
    const ctx={URLSearchParams,location:{search:''}};
    ctx.window=ctx;
    vm.runInNewContext(read('site-language.js'),ctx);
    for(const lang of ['vi','fr']) {
        vm.runInNewContext(read('locales/'+lang+'-'+(classroom?'classroom':'explorer')+'.js'),ctx);
    }
    ctx.document={addEventListener(){},readyState:'loading'};
    vm.runInNewContext(read(classroom?'classroom.js':'locales/explorer.js'),ctx);
    dictionaries.set(classroom,ctx.SiteLanguage);
    return ctx.SiteLanguage;
}
function render(page,edition) {
    const {lang,dir,tag}=edition;
    const lesson=page==='classroom', home=page==='index';
    const english=read(page+'.html'), translations=languageKit(lesson);
    const translate=(en,zh)=>lang==='zh'?zh:translations.t(en,lang);
    const slug=home?'':page+'.html';
    const href=site+dir+'/'+slug;
    const displayName=english.match(/data-page-planet="(\w+)"/)?.[1];
    const planet=displayName && translate(displayName,names[displayName]);
    const title=lesson?edition.lesson:home?edition.home:edition.planet(planet);
    const start=english.indexOf('<body');
    let head=english.slice(0,start),body=english.slice(start);
    if(start<0 || !head.includes('hreflang="'+tag+'" href="'+href+'"')) throw Error('Missing alternate for '+href);
    // Only the leaf nodes marked by the original template are eligible.
    body=body.replace(/<([a-z][\w-]*)\b([^<>]*?\sdata-zh="([^"]*)"[^<>]*)>([^<>]*)<\/\1>/gi,
        (match,element,attributes,zh,en)=>{
            const value=translate(decode(en),decode(zh));
            if(!value.trim()) return match;
            return '<'+element+attributes+' data-en="'+escape(decode(en))+'">'+escape(value)+'</'+element+'>';
        });
    for(const [field,key] of [['aria-label','label'],['title','title'],['placeholder','placeholder']]) {
        const pattern=new RegExp('(<[a-z][^<>]*?\\s'+field+'=")([^"]*)("[^<>]*?\\sdata-zh-'+key+'=")([^"]*)"','gi');
        body=body.replace(pattern,(_,start,en,mid,zh)=>start+escape(translate(decode(en),decode(zh)))+mid+zh+'" data-en-'+key+'="'+en+'"');
    }
    body=body.replace(/(data-focus="(\w+)"[^>]*>)(\w+)<\/a>/g,(_,open,name)=>open+translate(name,names[name])+'</a>')
        .replace('⌕ Search <kbd>','⌕ '+edition.search+' <kbd>')
        .replace(/(id="lang-toggle"[^>]*>)中文/,(_,open)=>open+(lang==='zh'?'中文':lang.toUpperCase()));
    // Render static links and scripts with paths that work even before JavaScript runs.
    body=body.replace('id="loading-retry" href=""','id="loading-retry" href="/'+dir+'/'+slug+'"')
        .replaceAll('href="classroom.html"','href="/'+dir+'/classroom.html"')
        .replaceAll('href="?focus=','href="/'+dir+'/?focus=')
        .replace(/href="(mercury|venus|earth|mars|jupiter|saturn|uranus|neptune)\.html" data-focus/g,'href="/'+dir+'/$1.html" data-focus')
        .replace(/href="\.\/"/g,'href="/'+dir+'/"');
    if(lesson) body=body.replace(/href="(experiments|embed|planet-sizes-and-distances|deep-space)\.html/g,'href="/$1.html');
    else head=head.replace('<meta charset="utf-8">','<meta charset="utf-8">\n    <base href="/">');
    const description=home?edition.description:decode(body.match(/<\/h1>\s*<p\b[^>]*>([^<]+)/)[1]);
    head=head.replace('<html lang="en">','<html lang="'+tag+'" data-edition="'+lang+'">')
        .replace(/<title>.*?<\/title>/,'<title>'+escape(title)+'</title>')
        .replace(/(<link rel="canonical" href=")[^"]+"/,'$1'+href+'"')
        .replace(/(<meta (?:name|property)="(?:og:|twitter:)?(description|title|url|image:alt)" content=")[^"]*"/g,
            (_,prefix,kind)=>prefix+escape(({title,description,url:href,'image:alt':planet||edition.alt})[kind])+'"');
    const articles=[...body.matchAll(/<details class="faq-item"><summary><h3\b[^>]*>([^<]*)<\/h3><\/summary><p\b[^>]*>([^<]*)<\/p>/g)];
    head=head.replace(/(<script [^>]*type="application\/ld\+json">)([\s\S]*?)<\/script>/g,(_,start,json)=>{
        const data=JSON.parse(json);
        data.inLanguage=tag;
        if(data['@type']==='FAQPage'){
            if(articles.length!==data.mainEntity.length) throw new Error('FAQ mismatch '+href);
            data.mainEntity.forEach((item,i)=>{
                item.name=decode(articles[i][1]); item.acceptedAnswer.text=decode(articles[i][2]);
            });
        } else if(data['@type']==='BreadcrumbList') {
            data.itemListElement[0].item=site+dir+'/';
            Object.assign(data.itemListElement[1],{name:planet,item:href});
        } else {
            Object.assign(data,{name:title,description,url:href});
            if(home) {data.headline=title;delete data.alternateName;data.operatingSystem=edition.browser;}
            if(data.about) data.about.name=planet;
            if(data.isPartOf) data.isPartOf.url=site+dir+'/';
            if(data.step) {
                const headings=[...body.matchAll(/<article class="lesson-card"[^>]*>[\s\S]*?<h[23]\b[^>]*>([^<]+)</g)];
                data.step.forEach((step,i)=>{step.url=href+new URL(step.url).hash;step.name=decode(headings[i][1]);});
            }
        }
        return start+'\n    '+JSON.stringify(data,null,2).replaceAll('<','\\u003c')+'\n    </script>';
    });
    return (head+body).replace(/((?:src|href)=")(?=(?:[\w.-]+\/)*[\w.-]+\.(?:js|css|png|webmanifest)(?:\?[^"]+)?")/g,'$1/');
}
function generate(check=false) {
    const files=[];
    for(const edition of editions) {
        const folder=path.join(root,edition.dir);
        if(!check) fs.mkdirSync(folder,{recursive:true});
        for(const page of pages) {
            const file=edition.dir+'/'+page+'.html';
            const html=render(page,edition);
            if(check) {
                if(html!==read(file)) throw Error('Stale translation: '+file+'. Run node scripts/generate-language-pages.cjs');
            } else fs.writeFileSync(path.join(root,file),html);
            files.push(file);
        }
    }
    return files;
}
module.exports={generate,pages,editions};
if(require.main===module) console.log('Language editions:',generate(process.argv.includes('--check')).length);
