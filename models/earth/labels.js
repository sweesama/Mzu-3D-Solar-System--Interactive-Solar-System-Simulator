// Strings use the same order as SiteLanguage.phrase on the astronomy pages.
const words = {
    title: ['Earth from orbit','从轨道看地球','Terra vista da órbita','La Tierra desde la órbita','Trái Đất từ quỹ đạo','La Terre depuis l’orbite'],
    back: ['Back to Earth','返回地球','Voltar à Terra','Volver a la Tierra','Về Trái Đất','Retour à la Terre'],
    evening: ['Twilight','晨昏线','Crepúsculo','Crepúsculo','Chạng vạng','Crépuscule'],
    clouds: ['Cloud tops','云海','Nuvens','Nubes','Tầng mây','Nuages'],
    sunrise: ['Sunrise','日出','Amanhecer','Amanecer','Bình minh','Aube'],
    night: ['Night lights','夜光','Luzes noturnas','Luces nocturnas','Đèn đêm','Lueurs nocturnes'],
    glint: ['Sunglint','海上逆光','Reflexo solar','Reflejo solar','Nắng trên biển','Reflet solaire'],
    orbit: ['Position in orbit','轨道位置','Posição na órbita','Posición en órbita','Vị trí trên quỹ đạo','Position en orbite'],
    lens: ['Vertical field of view','垂直视场','Campo de visão vertical','Campo de visión vertical','Trường nhìn dọc','Champ vertical'],
    altitude: ['Altitude','高度','Altitude','Altitud','Độ cao','Altitude'],
    loading: ['Loading cloud and night layers…','正在载入云层和夜光…','Carregando nuvens e luzes…','Cargando nubes y luces…',
        'Đang tải mây và đèn đêm…','Chargement des nuages et des lumières…'],
    fly: ['Fly','飞行','Voar','Volar','Bay','Survol'],
    pause: ['Pause','暂停','Pausar','Pausa','Tạm dừng','Pause'],
    reset: ['Reset view','复位','Redefinir vista','Restablecer vista','Đặt lại góc nhìn','Recentrer'],
    zoomIn: ['Zoom in','放大','Aproximar','Acercar','Phóng to','Agrandir'],
    zoomOut: ['Zoom out','缩小','Afastar','Alejar','Thu nhỏ','Réduire'],
    clean: ['Hide controls','隐藏控件','Ocultar controles','Ocultar controles','Ẩn điều khiển','Masquer les commandes'],
    explain: ['About this view','画面说明','Sobre esta vista','Sobre esta vista','Về góc nhìn này','À propos de cette vue'],
    source: ['Image sources','影像来源','Fontes das imagens','Fuentes de las imágenes','Nguồn hình ảnh','Sources des images'],
    help: ['Drag or use the arrows to move. Scroll to zoom.','拖动或按方向键移动，滚轮缩放。','Arraste ou use as setas para mover. Role para ampliar.',
        'Arrastra o usa las flechas para moverte. Desplaza para ampliar.','Kéo hoặc dùng phím mũi tên để di chuyển. Cuộn để thu phóng.',
        'Déplacez la vue avec la souris ou les flèches. Zoomez avec la molette.'],
    note: ['Simulation · 2016 night lights','模拟视角 · 2016 年夜光','Simulação · Luzes de 2016','Simulación · Luces de 2016','Mô phỏng · Ánh đèn năm 2016','Simulation · Lumières de 2016'],
    about: [
        'The main scene is paused. Move the camera over a spherical Earth, with the Sun at its typical apparent size. The camera path, daylight, clouds and rotation are illustrative. The night layer combines many cloud-free observations from 2016. Bright spots may include other light sources.',
        '太阳系已暂停。相机绕球形地球移动，太阳按常见视直径绘制。路径、光照、云和地球自转为示意。夜光来自 2016 年多次晴空观测合成，亮点也可能来自城市以外的光源。',
        'A cena principal está pausada. A câmera orbita uma Terra esférica com o Sol em seu tamanho aparente típico. Trajetória, iluminação, nuvens e rotação são ilustrativas. As luzes combinam observações sem nuvens de 2016 e podem incluir outras fontes.',
        'La escena principal está en pausa. La cámara orbita una Tierra esférica con el Sol a su tamaño aparente habitual. La ruta, la luz, las nubes y la rotación son ilustrativas. Las luces combinan observaciones sin nubes de 2016 e incluyen otras fuentes.',
        'Cảnh chính đang tạm dừng. Máy ảnh bay quanh Trái Đất hình cầu với Mặt Trời có kích thước biểu kiến điển hình. Đường bay, ánh sáng, mây và chuyển động quay chỉ để minh họa. Ảnh đêm ghép từ nhiều lần quan sát trời quang năm 2016. Đốm sáng có thể có nguồn khác ngoài đô thị.',
        'La scène principale est en pause. La caméra survole une Terre sphérique avec un Soleil de taille apparente habituelle. Le trajet, la lumière, les nuages et la rotation sont illustratifs. Les observations nocturnes par ciel clair de 2016 incluent aussi des sources autres que les villes.'
    ],
    changed: ['Resampled and shaded','已重采样并着色','Reamostrado e sombreado','Remuestreo y sombreado','Đã lấy mẫu lại và tô bóng','Rééchantillonnage et éclairage']
};
export const label = key => SiteLanguage.phrase(words[key]);
