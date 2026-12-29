// Same language order as SiteLanguage. These strings only load for 3D.
const labels={
    map:['2D map','二维星图','Mapa 2D','Mapa 2D','Bản đồ 2D','Carte 2D'],
    places:['Landmarks','地标','Locais','Lugares','Địa điểm','Repères'],
    all:['Entire galaxy','完整银河','Galáxia inteira','Galaxia completa','Toàn thiên hà','Galaxie entière'],
    model:['3D model','三维示意','Modelo 3D','Modelo 3D','Mô hình 3D','Modèle 3D'],
    key:['Simulated stars and dust · Catalogue markers','星点与尘埃为示意 · 地标按目录定位','Estrelas e poeira simuladas · Locais do catálogo','Estrellas y polvo simulados · Lugares del catálogo','Sao và bụi mô phỏng · Vị trí từ danh mục','Étoiles et poussières simulées · Repères du catalogue'],
    angle:['Tilted','斜视','Inclinada','Oblicua','Nghiêng','Inclinée'],
    top:['Face-on','俯视','De cima','Desde arriba','Từ trên','De face'],
    side:['Edge-on','侧视','De lado','De perfil','Cạnh đĩa','Profil'],
    orbit:['Orbit','环绕','Girar','Girar','Quay','Rotation'],
    dust:['Dust','尘埃','Poeira','Polvo','Bụi','Poussière'],
    centrePhoto:['View telescope images','查看银心观测图','Ver observações','Ver observaciones','Xem ảnh quan sát','Voir les observations'],
    nearby:['Nearby stars','近邻恒星','Estrelas próximas','Estrellas cercanas','Sao lân cận','Étoiles proches'],
    drag:['Drag to rotate · Pinch or scroll to zoom','拖动旋转 · 双指或滚轮缩放','Arraste para girar · Pinça ou roda para ampliar','Arrastra para girar · Pellizca o usa la rueda para acercarte','Kéo để xoay · Chụm hai ngón hoặc cuộn để thu phóng','Glisser pour tourner · Pincer ou faire défiler pour zoomer'],
    scene:['Rotate the Galaxy with the arrow keys. Use + and − to zoom. Escape returns to the map.','方向键旋转银河，＋ 和 − 缩放，Esc 返回星图。','Use as setas para girar, + e − para ampliar e Esc para voltar ao mapa.','Usa las flechas para girar, + y − para el zoom y Esc para volver al mapa.','Xoay bằng phím mũi tên. Dùng + và − để thu phóng. Nhấn Esc để về bản đồ.','Flèches pour tourner, + et − pour zoomer, Échap pour revenir à la carte.'],
    scale:['Scale at the focus','焦点处比例尺','Escala no foco','Escala en el punto de enfoque','Tỉ lệ tại tiêu điểm','Échelle au point visé'],
    plane:['Relative to the b = 0° plane','相对银纬 0° 参考面','Em relação ao plano b = 0°','Respecto al plano b = 0°','So với mặt phẳng b = 0°','Par rapport au plan b = 0°'],
    study:['Reading the model','读懂三维银河','Como ler o modelo','Cómo leer el modelo','Cách đọc mô hình','Lire le modèle'],
    composition:[
        'From inside the disc we cannot photograph the entire Galaxy. This illustration models a central bar, spiral arms and a warped disc. The star particles, red gas clouds, dust and colours are simulated. Switch off dust to see the light it hides.',
        '我们身处银盘，无法从外面拍下整个银河系。这里用模型展示银棒、旋臂和翘曲的银盘。星点、红色气体、尘埃与颜色均为示意。关掉尘埃，可以看到被它遮住的星光。',
        'Estamos dentro do disco e não podemos fotografar a galáxia inteira de fora. Esta ilustração mostra a barra, os braços e a curvatura do disco. As estrelas, o gás vermelho, a poeira e as cores são simulados. Desative a poeira para ver a luz que ela oculta.',
        'Estamos en el disco y no podemos fotografiar la galaxia entera desde fuera. Esta ilustración muestra la barra, los brazos y la curvatura del disco. Las estrellas, el gas rojo, el polvo y los colores son simulados. Desactiva el polvo para ver la luz que oculta.',
        'Từ trong đĩa thiên hà, ta không thể chụp toàn bộ Ngân Hà từ bên ngoài. Mô hình minh họa thanh trung tâm, các nhánh xoắn và đĩa bị uốn cong. Sao, khí đỏ, bụi và màu sắc là mô phỏng. Tắt bụi để thấy ánh sáng bị che khuất.',
        'Depuis le disque, impossible de photographier la Galaxie entière de l’extérieur. Cette illustration montre la barre centrale, les bras spiraux et le disque déformé. Les étoiles, le gaz rouge, la poussière et les couleurs sont simulés. Masquez la poussière pour révéler la lumière qu’elle absorbe.'
    ],
    coordinates:[
        'The Sun and the map centre are 26,670 light-years apart. Ten markers use catalogue directions and estimated distances. The signed height and dotted guide refer to the plane of Galactic latitude zero through the Sun. The physical midplane may differ.',
        '太阳距图中的银心约 26,670 光年。十个深空地标采用站内目录的方向和估计距离。高度正负和虚线以经过太阳的银纬 0° 平面为准，实际星盘中面可能有所偏移。',
        'O Sol e o centro do mapa estão separados por 26.670 anos-luz. Dez locais usam direções e distâncias estimadas do catálogo. A altura e a linha pontilhada referem-se ao plano de latitude galáctica zero que passa pelo Sol. O plano médio físico pode diferir.',
        'Entre el Sol y el centro del mapa hay 26.670 años luz. Diez lugares usan direcciones y distancias estimadas del catálogo. La altura y la línea discontinua se refieren al plano de latitud galáctica cero que pasa por el Sol. El plano medio físico puede diferir.',
        'Mặt Trời cách tâm bản đồ 26.670 năm ánh sáng. Mười địa điểm dùng hướng và khoảng cách ước tính từ danh mục. Độ cao có dấu và đường đứt nét lấy mốc là mặt phẳng vĩ độ thiên hà 0° qua Mặt Trời. Mặt phẳng giữa thực có thể khác.',
        'Le Soleil et le centre de la carte sont distants de 26 670 années-lumière. Dix repères utilisent les directions et les distances estimées du catalogue. La hauteur et les pointillés se réfèrent au plan de latitude galactique nulle passant par le Soleil. Le plan médian réel peut différer.'
    ],
    source:['Catalogue positions','目录位置','Posições do catálogo','Posiciones del catálogo','Vị trí danh mục','Positions du catalogue']
};
export const label=key=>SiteLanguage.phrase(labels[key]);
