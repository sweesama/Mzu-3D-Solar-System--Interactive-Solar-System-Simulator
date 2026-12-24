(function(root) {
    'use strict';
    const translations = {
        "CLASSROOM ACTIVITIES": ["ATIVIDADES EM SALA","ACTIVIDADES EN CLASE"],
        "Predict, test and explain": ["Prever, testar e explicar","Predecir, probar y explicar"],
        "Record a prediction, try the experiment and explain your observations. Your notes stay in this browser.": ["Registre uma previsão, faça o experimento e explique suas observações. Suas anotações ficam neste navegador.","Anota una predicción, haz el experimento y explica tus observaciones. Tus notas se quedan en este navegador."],
        "No account required": ["Sem conta","Sin cuenta"],
        "Choose a classroom activity": ["Escolha uma atividade","Elige una actividad"],
        "01 · Gravity": ["01 · Gravidade","01 · Gravedad"],
        "02 · Light speed": ["02 · Velocidade da luz","02 · Velocidad de la luz"],
        "03 · Seasons": ["03 · Estações","03 · Estaciones"],
        "04 · Solar mass": ["04 · Massa solar","04 · Masa solar"],
        "CLASS LINK": ["LINK DA AULA","ENLACE DE CLASE"],
        "Share an activity": ["Compartilhar uma atividade","Compartir una actividad"],
        "Share just the activity, model settings and language. Students open their own copy without signing in.": ["Compartilhe apenas a atividade, os parâmetros e o idioma. Cada estudante abre a própria cópia sem fazer login.","Comparte solo la actividad, los parámetros y el idioma. Cada estudiante abre su propia copia sin iniciar sesión."],
        "Teacher demo flow": ["Roteiro do professor","Guía docente"],
        "Project the board and ask students to choose a prediction and write a reason.": ["Projete o quadro e peça aos alunos uma previsão e uma justificativa.","Proyecta el panel y pide al alumnado una predicción y una justificación."],
        "Open the matching experiment and have students record a reading or observation.": ["Abra o experimento e peça que anotem uma medida ou observação.","Abre el experimento y pide que anoten una medida u observación."],
        "Return to the board, choose the observation and select “Verify observation”.": ["Volte ao quadro, selecione a observação e confira o resultado.","Vuelve al panel, elige la observación y comprueba el resultado."],
        "Reveal the teacher answer last, then compare the prediction, evidence and model boundary.": ["Revele a resposta no fim e discuta as previsões, evidências e limites do modelo.","Muestra la respuesta al final y compara la predicción, las pruebas y los límites del modelo."],

        'Classroom navigation':['Navegação da aula','Navegación de la clase'], 'Science lab':['Laboratório de ciência','Laboratorio de ciencia'], 'Embed':['Incorporar','Insertar'], 'Worksheet':['Folha de atividades','Hoja de trabajo'], 'Projector mode':['Modo projetor','Modo proyector'], 'Print worksheet':['Imprimir folha','Imprimir hoja'], 'CLASSROOM ACTIVITIES · 45 MINUTES':['ATIVIDADES DE AULA · 45 MINUTOS','ACTIVIDADES DE CLASE · 45 MINUTOS'], "Solar System classroom":["O Sistema Solar em sala de aula","El sistema solar en clase"], "Jump on the Moon, follow a ray of sunlight or change the Sun’s mass. Try four experiments and explain what you see.":["Pule na Lua, siga um raio de luz ou mude a massa do Sol. Teste suas ideias em quatro experimentos.","Salta en la Luna, sigue un rayo de luz o cambia la masa del Sol. Pon a prueba tus ideas con cuatro experimentos."], 'Designed for':['Indicado para','Diseñado para'], 'Small groups or whole-class projection':['Pequenos grupos ou projeção para toda a turma','Grupos pequeños o proyección para toda la clase'], 'No login. No student location collected.':['Sem login. Nenhuma localização de aluno é coletada.','Sin cuenta. No se recopila la ubicación del alumnado.'], 'Before class':['Antes da aula','Antes de la clase'], 'Open each experiment link and check that the animation plays.':['Abra cada experimento e confira se a animação funciona.','Abre cada experimento y comprueba que la animación funciona.'], 'Lesson rhythm':['Ritmo da aula','Ritmo de la clase'], 'Ask for a prediction, run the experiment, then explain the difference.':['Peça uma previsão, execute o experimento e explique a diferença.','Pide una predicción, ejecuta el experimento y explica la diferencia.'], 'Model boundary':['Limite do modelo','Límite del modelo'], 'These are visual teaching models, not precision forecasts.':['São modelos visuais para ensinar, não previsões de precisão.','Son modelos visuales para enseñar, no pronósticos de precisión.'], 'THREE SHORT LESSONS':['TRÊS AULAS CURTAS','TRES LECCIONES BREVES'], 'Start with a question':['Comece com uma pergunta','Empieza con una pregunta'], 'GRAVITY · MOTION':['GRAVIDADE · MOVIMENTO','GRAVEDAD · MOVIMIENTO'], 'LIGHT · DISTANCE':['LUZ · DISTÂNCIA','LUZ · DISTANCIA'], 'AXIS · DAYLIGHT':['EIXO · LUZ DO DIA','EJE · LUZ DIURNA'], '10–15 MIN':['10–15 MIN','10–15 MIN'], '15 MIN':['15 MIN','15 MIN'], 'Where can the same jump go higher?':['Onde o mesmo salto pode ser mais alto?','¿Dónde puede ser más alto el mismo salto?'], 'How old is the sunlight we see?':['Quão antiga é a luz solar que vemos?','¿Qué antigüedad tiene la luz solar que vemos?'], 'Are seasons caused by distance or tilt?':['As estações são causadas pela distância ou pela inclinação?','¿Las estaciones las causa la distancia o la inclinación?'], 'Goal':['Objetivo','Objetivo'], 'Predict':['Preveja','Predice'], 'Try it':['Experimente','Pruébalo'], 'Discuss':['Discuta','Comenta'], 'Open the gravity experiment →':['Abrir o experimento de gravidade →','Abrir el experimento de gravedad →'], 'Open the light-speed experiment →':['Abrir o experimento da velocidade da luz →','Abrir el experimento de velocidad de la luz →'], 'Open the seasons experiment →':['Abrir o experimento das estações →','Abrir el experimento de estaciones →'], 'Extension: eclipse experiment →':['Extensão: experimento de eclipses →','Ampliación: experimento de eclipses →'], 'Teacher reveal':['Resposta do professor','Respuesta del docente'], 'STUDENT WORKSHEET':['FOLHA DO ALUNO','HOJA DEL ALUMNADO'], 'Predict · record · explain':['Preveja · registre · explique','Predice · registra · explica'], 'Show teacher hints':['Mostrar dicas do professor','Mostrar pistas del docente'], 'Gravity':['Gravidade','Gravedad'], 'Light speed':['Velocidade da luz','Velocidad de la luz'], 'Seasons':['Estações','Estaciones'], 'Science notes and model limits':['Notas científicas e limites do modelo','Notas científicas y límites del modelo'], 'JPL planet data':['Dados planetários do JPL','Datos planetarios de JPL'], 'NASA seasons':['Estações da NASA','Estaciones de NASA'], 'Back to the science lab':['Voltar ao laboratório','Volver al laboratorio'], 'Enable JavaScript for projector and print controls.':['Ative o JavaScript para usar os controles de projeção e impressão.','Activa JavaScript para usar los controles de proyección e impresión.'], 'Scale warning':['Aviso de escala','Aviso de escala'], 'Read the picture carefully':['Leia a imagem com atenção','Lee la imagen con atención'], 'The classroom animation enlarges bodies and compresses distances so the system fits on screen. It is a teaching diagram, not a physical scale drawing. Use the displayed values or the sizes-and-distances table for real numbers; do not measure the screen with a ruler.':['A animação da sala de aula amplia os corpos e comprime as distâncias para que o sistema caiba na tela. É um diagrama didático, não um desenho em escala física. Use os valores exibidos ou a tabela de tamanhos e distâncias para os números reais; não meça a tela com uma régua.','La animación de clase amplía los cuerpos y comprime las distancias para que el sistema quepa en la pantalla. Es un diagrama didáctico, no un dibujo a escala física. Usa los valores mostrados o la tabla de tamaños y distancias para los números reales; no midas la pantalla con una regla.'], 'View real sizes & distances →':['Ver tamanhos e distâncias reais →','Ver tamaños y distancias reales →'], 'Extension: from the Solar System into deep space →':['Extensão: do Sistema Solar ao espaço profundo →','Ampliación: del Sistema Solar al espacio profundo →'], 'Scale':['Escala','Escala'], 'Why can’t you measure the real distance with a ruler on this animation? Name one correct source for a real value.':['Por que não é possível medir a distância real com uma régua nesta animação? Cite uma fonte correta para um valor real.','¿Por qué no puedes medir la distancia real con una regla en esta animación? Nombra una fuente correcta para obtener un valor real.'], 'Bodies are enlarged and distances are compressed for visibility; the picture is not one physical scale. Use the displayed values or the sizes-and-distances table, not the screen as a ruler.':['Os corpos são ampliados e as distâncias são comprimidas para facilitar a visualização; a imagem não tem uma única escala física. Use os valores exibidos ou a tabela de tamanhos e distâncias, não a tela como régua.','Los cuerpos se amplían y las distancias se comprimen para facilitar la visibilidad; la imagen no tiene una única escala física. Usa los valores mostrados o la tabla de tamaños y distancias, no la pantalla como regla.'], 'Hint: bodies are enlarged and distances are compressed for visibility. Use the displayed values or the sizes-and-distances table; do not treat the picture as a scale drawing.':['Dica: os corpos são ampliados e as distâncias são comprimidas para facilitar a visualização. Use os valores exibidos ou a tabela de tamanhos e distâncias; não trate a imagem como um desenho em escala.','Pista: los cuerpos se amplían y las distancias se comprimen para facilitar la visibilidad. Usa los valores mostrados o la tabla de tamaños y distancias; no trates la imagen como un dibujo a escala.']
    };
    translations['The classroom animation enlarges bodies and compresses distances so the system fits on screen. This teaching view prioritizes visibility. Read real numbers from the page or the sizes-and-distances table. Screen lengths have no measurement value.'] = ['A animação da sala amplia os corpos e comprime as distâncias para o sistema caber na tela. Esta visão didática prioriza a visibilidade. Leia os valores reais na página ou na tabela de tamanhos e distâncias. O comprimento na tela serve apenas para visualizar.', 'La animación de clase amplía los cuerpos y comprime las distancias para que el sistema quepa en la pantalla. Esta vista didáctica prioriza la visibilidad. Lee los valores reales en la página o en la tabla de tamaños y distancias. La longitud en pantalla sirve solo para visualizar.'];
    translations['For reference, Earth’s mean distance from the Sun is about 149.6 million km and Earth’s diameter is about 12,742 km.'] = ['Como referência, a distância média da Terra ao Sol é de cerca de 149,6 milhões de km e o diâmetro da Terra é de cerca de 12.742 km.', 'Como referencia, la distancia media de la Tierra al Sol es de unos 149,6 millones de km y el diámetro de la Tierra es de unos 12.742 km.'];
    translations['Bodies are enlarged and distances are compressed for visibility. This teaching view prioritizes clear observation. Use the displayed values or the sizes-and-distances table. Screen lengths have no measurement value.'] = ['Os corpos são ampliados e as distâncias são comprimidas para facilitar a visualização. Esta visão didática prioriza a observação clara. Use os valores exibidos ou a tabela de tamanhos e distâncias. O comprimento na tela serve apenas para visualizar.', 'Los cuerpos se amplían y las distancias se comprimen para facilitar la visibilidad. Esta vista didáctica prioriza la observación clara. Usa los valores mostrados o la tabla de tamaños y distancias. La longitud en pantalla sirve solo para visualizar.'];
    translations['What do screen lengths represent in this animation? Name one correct source for a real distance.'] = ['O que representam os comprimentos na tela nesta animação? Cite uma fonte correta para uma distância real.', '¿Qué representan las longitudes en pantalla en esta animación? Nombra una fuente correcta para una distancia real.'];
    translations['Hint: bodies are enlarged and distances are compressed for visibility. Use the displayed values or the sizes-and-distances table. Use the picture for observation.'] = ['Dica: os corpos são ampliados e as distâncias são comprimidas para facilitar a visualização. Use os valores exibidos ou a tabela de tamanhos e distâncias. Use a imagem para observar.', 'Pista: los cuerpos se amplían y las distancias se comprimen para facilitar la visibilidad. Usa los valores mostrados o la tabla de tamaños y distancias. Usa la imagen para observar.'];
    root.SiteLanguage?.register({
        '3D Solar System':['Sistema Solar 3D','Sistema Solar 3D'], 'CLASSROOM ACTIVITIES · 45 MINUTES':['ATIVIDADES DE AULA · 45 MINUTOS','ACTIVIDADES DE CLASE · 45 MINUTOS'], 'GRAVITY · MOTION':['GRAVIDADE · MOVIMENTO','GRAVEDAD · MOVIMIENTO'], 'LIGHT · DISTANCE':['LUZ · DISTÂNCIA','LUZ · DISTANCIA'], 'AXIS · DAYLIGHT':['EIXO · LUZ DO DIA','EJE · LUZ DIURNA'],
        'Use Earth as the reference, then choose the Moon and Mars to compare how gravity changes height and time in the air.':['Use a Terra como referência, depois escolha a Lua e Marte para comparar como a gravidade muda a altura e o tempo no ar.','Usa la Tierra como referencia, luego elige la Luna y Marte para comparar cómo la gravedad cambia la altura y el tiempo en el aire.'],
        'Connect the strength of gravity to an observed motion.':['Relacione a força da gravidade ao movimento observado.','Relaciona la fuerza de la gravedad con el movimiento observado.'],
        'With the same launch speed, which gives the highest jump: Earth, the Moon or Mars, and why?':['Com a mesma velocidade inicial, onde o salto é mais alto: na Terra, na Lua ou em Marte, e por quê?','Con la misma velocidad inicial, ¿dónde es más alto el salto: en la Tierra, la Luna o Marte, y por qué?'],
        'Open the lab, use Earth as the reference, then choose the Moon and Mars and record height and flight time.':['Abra o laboratório, use a Terra como referência, depois escolha a Lua e Marte e registre a altura e o tempo de voo.','Abre el laboratorio, usa la Tierra como referencia, luego elige la Luna y Marte y registra la altura y el tiempo de vuelo.'],
        'Which real-world factors are omitted? How would they change the result?':['Quais fatores reais foram omitidos? Como mudariam o resultado?','¿Qué factores reales se omiten? ¿Cómo cambiarían el resultado?'],
        'At the same launch speed, weaker gravity gives a higher peak and longer flight. Air resistance and body posture are not included in this model.':['Com a mesma velocidade inicial, uma gravidade menor dá um pico mais alto e um voo mais longo. A resistência do ar e a postura não entram no modelo.','Con la misma velocidad inicial, una gravedad menor da un pico más alto y un vuelo más largo. El modelo no incluye resistencia del aire ni postura.'],
        'Send a light pulse from the Sun and watch distance become travel time.':['Envie um pulso de luz do Sol e veja a distância virar tempo de viagem.','Envía un pulso de luz desde el Sol y observa cómo la distancia se convierte en tiempo de viaje.'],
        'Explain that light has a finite speed, so distance means looking into the past.':['Explique que a luz tem velocidade finita, por isso a distância significa olhar para o passado.','Explica que la luz tiene una velocidad finita, así que la distancia significa mirar al pasado.'],
        'Which receives sunlight last: Earth, Jupiter or Neptune?':['Quem recebe a luz solar por último: Terra, Júpiter ou Netuno?','¿Quién recibe la luz solar en último lugar: la Tierra, Júpiter o Neptuno?'],
        'Select each planet, start the pulse and record the displayed time.':['Selecione cada planeta, inicie o pulso e registre o tempo mostrado.','Selecciona cada planeta, inicia el pulso y registra el tiempo mostrado.'],
        'Why are bodies enlarged in the animation? Does that change the light-travel time?':['Por que os corpos são ampliados na animação? Isso muda o tempo da luz?','¿Por qué se amplían los cuerpos en la animación? ¿Cambia eso el tiempo de la luz?'],
        'In this simplified model, Neptune has the longest path and the largest delay. Enlarged bodies improve visibility and do not change the distance calculation.':['Neste modelo simplificado, Netuno tem o caminho e o atraso maiores. Os corpos ampliados facilitam a visão e não mudam o cálculo da distância.','En este modelo simplificado, Neptuno tiene el recorrido y el retraso mayores. Ampliar los cuerpos mejora la visibilidad y no cambia el cálculo.'],
        'Set the axial tilt to zero, then compare daylight in both hemispheres with the real tilt.':['Defina a inclinação axial como zero e compare a luz do dia nos dois hemisférios com a inclinação real.','Pon la inclinación axial en cero y compara la luz diurna de ambos hemisferios con la inclinación real.'],
        'Use daylight length and solar angle to explain seasons.':['Use a duração do dia e o ângulo solar para explicar as estações.','Usa la duración del día y el ángulo solar para explicar las estaciones.'],
        'If the axis had no tilt, would there still be seasons?':['Se o eixo não tivesse inclinação, ainda haveria estações?','Si el eje no tuviera inclinación, ¿seguiría habiendo estaciones?'],
        'Observe 23.44°, then set 0° and compare daylight at one latitude.':['Observe 23,44° e depois defina 0° para comparar a luz do dia em uma latitude.','Observa 23,44° y después pon 0° para comparar la luz diurna en una latitud.'],
        'Why are the seasons opposite in the two hemispheres? Which factors are omitted?':['Por que as estações são opostas nos hemisférios? Quais fatores foram omitidos?','¿Por qué las estaciones son opuestas en los hemisferios? ¿Qué factores se omiten?'],
        'Axial tilt changes the angle of sunlight and the length of daylight. It drives the seasons in this lesson. The model omits atmospheric refraction and complex terrain.':['A inclinação axial muda o ângulo da luz e a duração do dia. Ela causa as estações nesta aula. O modelo ignora a refração atmosférica e o relevo.','La inclinación axial cambia el ángulo de la luz y la duración del día. Causa las estaciones en esta lección. El modelo omite la refracción atmosférica y el terreno.'],
        'Name: ____________________　Group: ____________________　Date: ____________________':['Nome: ____________________　Grupo: ____________________　Data: ____________________','Nombre: ____________________　Grupo: ____________________　Fecha: ____________________'],
        'Predict which world gives the highest jump and write two pieces of evidence from the lab.':['Preveja qual mundo dá o salto mais alto e escreva duas evidências do laboratório.','Predice qué mundo da el salto más alto y escribe dos pruebas del laboratorio.'],
        'Record the difference between sunlight reaching Earth and Neptune, and explain why.':['Registre a diferença entre a luz que chega à Terra e a Netuno e explique por quê.','Registra la diferencia entre la luz que llega a la Tierra y a Neptuno y explica por qué.'],
        'In one sentence, explain how axial tilt changes daylight.':['Em uma frase, explique como a inclinação axial muda a luz do dia.','En una frase, explica cómo la inclinación axial cambia la luz diurna.'],
        'Hint: compare gravity, peak height and flight time at the same launch speed.':['Dica: compare gravidade, altura máxima e tempo de voo com a mesma velocidade inicial.','Pista: compara gravedad, altura máxima y tiempo de vuelo con la misma velocidad inicial.'],
        'Hint: a longer path means a longer travel time for light.':['Dica: um caminho maior significa mais tempo de viagem para a luz.','Pista: un recorrido más largo significa más tiempo de viaje para la luz.'],
        'Hint: compare daylight length and solar angle at 23.44° and 0°.':['Dica: compare a duração do dia e o ângulo solar em 23,44° e 0°.','Pista: compara la duración del día y el ángulo solar a 23,44° y 0°.'],
        'Use the print button with hints hidden to print a blank worksheet.':['Use o botão de impressão com as dicas ocultas para imprimir uma folha em branco.','Usa el botón de impresión con las pistas ocultas para imprimir una hoja en blanco.'],
        'Hide teacher hints':['Ocultar dicas do professor','Ocultar pistas del docente']
    });
    root.SiteLanguage?.register(translations);
    const $ = id => document.getElementById(id);
    const lessonTitles = {
        "zh": "太阳系互动课堂 · 四个实验与三节短课",
        "es": "El sistema solar en clase | Cuatro experimentos y tres lecciones",
        "pt": "Sistema Solar em sala de aula | Quatro experimentos e três aulas",
        "vi": "Hệ Mặt Trời trong lớp học | Bốn thí nghiệm và ba bài học",
        "fr": "Le Système solaire en classe | Quatre expériences et trois leçons"
    };
    const hintLabel = (show, language) => language === 'zh' ? (show ? '隐藏教师提示' : '显示教师提示')
        : root.SiteLanguage.t(show ? 'Hide teacher hints' : 'Show teacher hints', language);
    function render(language) {
        const projector = $('projector');
        if (projector) projector.setAttribute('aria-pressed', String(document.body.classList.contains('projector')));
        const hints = $('show-answers');
        if (hints) hints.textContent = hintLabel(hints.getAttribute('aria-expanded') === 'true', language);
        document.title = lessonTitles[language] || 'Solar System Classroom Activities | 4 Experiments and 3 Lessons';
    }
    function setup() {
        $('projector')?.addEventListener('click', () => {
            document.body.classList.toggle('projector');
            const active = document.body.classList.contains('projector');
            $('projector').setAttribute('aria-pressed', String(active));
            root.scrollTo({top:0,behavior:'instant'});
        });
        document.addEventListener('keydown',event=>{
            if(event.key==='Escape' && document.body.classList.contains('projector')) $('projector').click();
        });
        $('print-sheet')?.addEventListener('click', () => window.print());
        $('show-answers')?.addEventListener('click', event => {
            const button = event.currentTarget;
            const show = button.getAttribute('aria-expanded') !== 'true';
            button.setAttribute('aria-expanded', String(show));
            button.textContent = hintLabel(show, root.SiteLanguage?.read?.() || 'en');
            document.querySelectorAll('.answer-hint').forEach(node => { node.hidden = !show; });
        });
        root.SiteLanguage?.bind('lang-toggle', render);
        render(root.SiteLanguage?.read?.() || 'en');
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', setup, { once:true }); else setup();
})(window);

// The classroom board is deliberately self-contained. It keeps the activity
// state in a URL fragment so a teacher can share a setup without an account or
// sending student writing to the server.
(function(root) {
    'use strict';
    const $ = id => document.getElementById(id);
    const language = () => {
        const value = root.SiteLanguage?.read?.() || document.documentElement.dataset.edition || 'en';
        return value === 'zh-CN' ? 'zh' : value.split('-')[0];
    };
    const copy = (en, zh, pt, es, vi, fr) => ({ en, zh, pt, es, vi, fr });
    const text = (value, lang = language()) => value?.[lang] || value?.en || '';
    const ui = {
        prediction: copy('My prediction', '我的预测', 'Minha previsão', 'Mi predicción', 'Dự đoán của tôi', 'Ma prévision'),
        observation: copy('After the experiment, I observed', '实验后，我观察到', 'Depois do experimento, observei', 'Después del experimento, observé', 'Sau thí nghiệm, tôi quan sát thấy', 'Après l’expérience, j’ai observé'),
        evidence: copy('Evidence or reasoning', '证据或理由', 'Evidência ou raciocínio', 'Evidencia o razonamiento', 'Bằng chứng hoặc lý do', 'Preuve ou raisonnement'),
        evidencePlaceholder: copy('Write one measured value or observation.', '写下一个测量值或观察结果。', 'Escreva um valor medido ou uma observação.', 'Escribe un valor medido u observación.', 'Viết một giá trị đo được hoặc quan sát.', 'Écrivez une valeur mesurée ou une observation.'),
        record: copy('Record prediction', '记录预测', 'Registrar previsão', 'Guardar predicción', 'Lưu dự đoán', 'Enregistrer la prévision'),
        verify: copy('Verify observation', '核对观察结果', 'Verificar observação', 'Verificar observación', 'Kiểm tra quan sát', 'Vérifier l’observation'),
        reveal: copy('See explanation','查看解释','Ver explicação','Ver explicación','Xem giải thích','Voir l’explication'),
        open: copy('Open the matching experiment ↗', '打开对应实验 ↗', 'Abrir o experimento correspondente ↗', 'Abrir el experimento correspondiente ↗', 'Mở thí nghiệm tương ứng ↗', 'Ouvrir l’expérience correspondante ↗'),
        copyLink: copy('Copy class link', '复制课堂链接', 'Copiar link da aula', 'Copiar enlace de clase', 'Sao chép liên kết lớp học', 'Copier le lien de classe'),
        clear: copy('Clear this board', '清除本活动记录', 'Limpar este quadro', 'Borrar este tablero', 'Xóa bảng này', 'Effacer ce tableau'),
        predictionSaved: copy('Prediction saved. Run the experiment and record what you observe.', '预测已保存。请运行实验并记录观察结果。', 'Previsão salva. Faça o experimento e registre o que observou.', 'Predicción guardada. Haz el experimento y registra lo que observas.', 'Đã lưu dự đoán. Hãy làm thí nghiệm và ghi lại quan sát.', 'Prévision enregistrée. Faites l’expérience et notez votre observation.'),
        chooseObservation: copy('Choose an observation before checking it.', '请先选择观察结果再进行核对。', 'Escolha uma observação antes de verificar.', 'Elige una observación antes de comprobarla.', 'Hãy chọn một quan sát trước khi kiểm tra.', 'Choisissez une observation avant de vérifier.'),
        agrees: copy('Your observation agrees with this model. Add the evidence you measured and explain why.', '你的观察结果与这个模型一致。请补充测量证据并解释原因。', 'Sua observação concorda com este modelo. Acrescente a evidência e explique por quê.', 'Tu observación coincide con este modelo. Añade la evidencia y explica por qué.', 'Quan sát của bạn phù hợp với mô hình này. Hãy thêm bằng chứng và giải thích.', 'Votre observation correspond à ce modèle. Ajoutez la preuve mesurée et expliquez pourquoi.'),
        tryAgain: copy('The observation does not match this model yet. Run the experiment again and compare the displayed values.', '观察结果暂时与模型不符。请再次运行实验并比较页面读数。', 'A observação ainda não corresponde ao modelo. Faça o experimento novamente e compare os valores exibidos.', 'La observación aún no coincide con el modelo. Repite el experimento y compara los valores.', 'Quan sát chưa khớp mô hình. Hãy làm lại thí nghiệm và so sánh các giá trị hiển thị.', 'L’observation ne correspond pas encore au modèle. Recommencez et comparez les valeurs affichées.'),
        revealText: copy('Model answer', '模型答案', 'Resposta do modelo', 'Respuesta del modelo', 'Đáp án mô hình', 'Réponse du modèle'),
        copied: copy("Class link copied. Answers stay private.", "已复制课堂链接，未包含答案。", "Link copiado sem as respostas.", "Enlace copiado sin las respuestas.", "Đã sao chép liên kết, không kèm đáp án.", "Lien copié sans les réponses."),
        copyFailed: copy("Copy the selected link.", "请复制选中的链接。", "Copie o link selecionado.", "Copia el enlace seleccionado.", "Sao chép liên kết đã chọn.", "Copiez le lien sélectionné."),
        cleared: copy('This board is ready for a new activity.', '本活动已清空，可以开始新的活动。', 'Este quadro está pronto para uma nova atividade.', 'El tablero está listo para otra actividad.', 'Bảng đã sẵn sàng cho hoạt động mới.', 'Le tableau est prêt pour une nouvelle activité.'),
        account: copy('NO ACCOUNT', '无需账户', 'SEM CONTA', 'SIN CUENTA', 'KHÔNG CẦN TÀI KHOẢN', 'SANS COMPTE'),
        projection: copy('Works for projection and small groups', '适合投影与小组活动', 'Funciona para projeção e pequenos grupos', 'Funciona para proyección y grupos pequeños', 'Phù hợp trình chiếu và nhóm nhỏ', 'Pour projection et petits groupes'),
        modelParameters: copy('MODEL PARAMETERS · DIRECT CONTROL', '模型参数 · 直接操作', 'PARÂMETROS DO MODELO · CONTROLE DIRETO', 'PARÁMETROS DEL MODELO · CONTROL DIRECTO', 'THAM SỐ MÔ HÌNH · ĐIỀU KHIỂN TRỰC TIẾP', 'PARAMÈTRES DU MODÈLE · CONTRÔLE DIRECT'),
        sunMass: copy('Sun mass', '太阳质量', 'Massa do Sol', 'Masa del Sol', 'Khối lượng Mặt Trời', 'Masse du Soleil'),
        planetSpeed: copy('Planet speed', '行星速度', 'Velocidade do planeta', 'Velocidad del planeta', 'Vận tốc hành tinh', 'Vitesse de la planète'),
        massNote: copy("Start at 1 AU with a tangential velocity. The dashed circle marks the original orbit. Adjust the speed until the paths overlap.", "从 1 个天文单位处沿切线方向出发。虚线是原来的圆轨道。试着调节速度，让两条轨迹重合。", "Comece a 1 UA com velocidade tangencial. O círculo tracejado é a órbita original. Ajuste a velocidade para sobrepor as trajetórias.", "Parte a 1 UA con velocidad tangencial. El círculo discontinuo es la órbita inicial. Ajusta la velocidad hasta que coincidan las trayectorias.", "Xuất phát ở 1 AU với vận tốc tiếp tuyến. Nét đứt là quỹ đạo tròn ban đầu. Chỉnh tốc độ để hai đường trùng nhau.", "Départ à 1 UA avec une vitesse tangentielle. Le cercle en pointillés indique l’orbite initiale. Ajustez la vitesse pour superposer les trajectoires."),
        checkSpeed: copy('Check circular-orbit speed', '核对圆轨道速度', 'Verificar velocidade orbital circular', 'Verificar velocidad orbital circular', 'Kiểm tra vận tốc quỹ đạo tròn', 'Vérifier la vitesse orbitale circulaire'),
        speedCorrect: copy('The required speed is {speed}× the original. Your setting is within {delta}×.', '所需速度是原速度的 {speed}×。你当前的设置相差 {delta}×。', 'A velocidade necessária é {speed}× a original. Sua configuração está a {delta}×.', 'La velocidad necesaria es {speed}× la original. Tu ajuste difiere en {delta}×.', 'Vận tốc cần thiết là {speed}× ban đầu. Thiết lập của bạn chênh {delta}×.', 'La vitesse nécessaire est {speed}× l’originale. Votre réglage diffère de {delta}×.'),
        speedWrong: copy('For a circular orbit, set the planet speed to {speed}×. The model keeps the starting radius fixed.', '要保持圆轨道，请把行星速度设为 {speed}×。模型固定起始轨道半径。', 'Para manter uma órbita circular, defina a velocidade como {speed}×. O modelo mantém o raio inicial.', 'Para mantener una órbita circular, ajusta la velocidad a {speed}×. El modelo mantiene fijo el radio inicial.', 'Để giữ quỹ đạo tròn, hãy đặt vận tốc là {speed}×. Mô hình giữ nguyên bán kính ban đầu.', 'Pour conserver une orbite circulaire, réglez la vitesse à {speed}×. Le modèle conserve le rayon initial.'),
        massReveal: copy('At {mass}× solar mass, the circular speed at the same radius is {speed}× the original speed.', '太阳质量为 {mass}× 时，在相同轨道半径上的圆轨道速度是原速度的 {speed}×。', 'Com massa solar de {mass}×, a velocidade circular no mesmo raio é {speed}× a original.', 'Con una masa solar de {mass}×, la velocidad circular al mismo radio es {speed}× la original.', 'Với khối lượng Mặt Trời {mass}×, vận tốc quỹ đạo tròn ở cùng bán kính là {speed}× ban đầu.', 'Avec une masse solaire de {mass}×, la vitesse circulaire au même rayon vaut {speed}× la vitesse initiale.'),
        massWorksheetLabel: copy('Solar mass', '太阳质量', 'Massa solar', 'Masa solar', 'Khối lượng Mặt Trời', 'Masse solaire'),
        massWorksheetPrompt: copy('If the Sun doubled in mass, how much faster would Earth need to travel to stay circular at the same orbital radius?', '如果太阳质量翻倍，要保持地球在相同轨道半径上做圆周运动，速度应变为原来的多少倍？', 'Se a massa do Sol dobrasse, quão mais rápido a Terra precisaria viajar para manter uma órbita circular no mesmo raio?', 'Si la masa del Sol se duplicara, ¿cuánto más rápido tendría que viajar la Tierra para mantener una órbita circular al mismo radio?', 'Nếu khối lượng Mặt Trời tăng gấp đôi, Trái Đất cần chuyển động nhanh hơn bao nhiêu để giữ quỹ đạo tròn ở cùng bán kính?', 'Si la masse du Soleil doublait, à quelle vitesse la Terre devrait-elle se déplacer pour rester sur une orbite circulaire au même rayon ?'),
        massWorksheetHint: copy('Hint: circular-orbit speed is proportional to the square root of the central mass.', '提示：圆轨道速度与中心天体质量的平方根成正比。', 'Dica: a velocidade circular é proporcional à raiz quadrada da massa central.', 'Pista: la velocidad circular es proporcional a la raíz cuadrada de la masa central.', 'Gợi ý: vận tốc quỹ đạo tròn tỉ lệ với căn bậc hai của khối lượng trung tâm.', 'Indice : la vitesse circulaire est proportionnelle à la racine carrée de la masse centrale.'),
        classLinkOnly: copy("On a shared computer, clear the board after class. Do not enter personal details.", "请勿填写个人信息。使用公共设备时，请在下课后清除记录。", "Evite dados pessoais. Em computador compartilhado, limpe o quadro após a aula.", "Evita datos personales. En equipos compartidos, borra el panel al terminar.", "Đừng nhập thông tin cá nhân. Hãy xóa bảng sau giờ học nếu dùng máy chung.", "Évitez les données personnelles. Sur un appareil partagé, effacez le tableau après le cours."),
    };
    const activities = {
        gravity: {
            step:'01', label:copy('GRAVITY · MOTION','重力 · 运动','GRAVIDADE · MOVIMENTO','GRAVEDAD · MOVIMIENTO','TRỌNG LỰC · CHUYỂN ĐỘNG','GRAVITÉ · MOUVEMENT'),
            question:copy('Where would the same jump go highest?','同样的起跳速度，哪里能跳得更高？','Onde o mesmo salto seria mais alto?','¿Dónde sería más alto el mismo salto?','Cú nhảy giống nhau sẽ cao nhất ở đâu?','Où le même saut serait-il le plus haut ?'),
            options:[['earth',copy('Earth','地球','Terra','Tierra','Trái Đất','Terre')],['moon',copy('Moon','月球','Lua','Luna','Mặt Trăng','Lune')],['mars',copy('Mars','火星','Marte','Marte','Sao Hỏa','Mars')]], answer:'moon',
            answerText:copy('The Moon is the model answer. With the same launch speed, weaker gravity gives a higher peak and longer flight.','模型答案是月球。同样起跳速度下，重力越弱，最高点越高，滞空时间越长。','A resposta do modelo é a Lua. Com a mesma velocidade inicial, a gravidade menor dá um pico mais alto e um voo mais longo.','La respuesta del modelo es la Luna. Con la misma velocidad inicial, una gravedad menor da un pico más alto y un vuelo más largo.','Đáp án mô hình là Mặt Trăng. Với cùng vận tốc ban đầu, trọng lực yếu hơn cho đỉnh cao hơn và thời gian bay lâu hơn.','La réponse du modèle est la Lune. À vitesse initiale égale, une gravité plus faible donne un saut plus haut et plus long.'), experiment:'experiments.html#jump'
        },
        light: {
            step:'02', label:copy('LIGHT · DISTANCE','光 · 距离','LUZ · DISTÂNCIA','LUZ · DISTANCIA','ÁNH SÁNG · KHOẢNG CÁCH','LUMIÈRE · DISTANCE'),
            question:copy('Which receives sunlight last?','哪一个最晚收到太阳光？','Qual recebe a luz solar por último?','¿Cuál recibe la luz solar en último lugar?','Nơi nào nhận ánh sáng Mặt Trời muộn nhất?','Quel monde reçoit la lumière du Soleil en dernier ?'),
            options:[['earth',copy('Earth','地球','Terra','Tierra','Trái Đất','Terre')],['jupiter',copy('Jupiter','木星','Júpiter','Júpiter','Sao Mộc','Jupiter')],['neptune',copy('Neptune','海王星','Netuno','Neptuno','Sao Hải Vương','Neptune')]], answer:'neptune',
            answerText:copy('The model answer is Neptune. Its longer path from the Sun produces the largest light-travel delay.','模型答案是海王星。它到太阳的光程最长，因此延迟最大。','A resposta do modelo é Netuno. O caminho mais longo desde o Sol produz o maior atraso.','La respuesta del modelo es Neptuno. Su recorrido más largo desde el Sol produce el mayor retraso.','Đáp án mô hình là Sao Hải Vương. Quãng đường dài hơn từ Mặt Trời tạo ra độ trễ lớn nhất.','La réponse du modèle est Neptune. Son trajet plus long depuis le Soleil produit le plus grand délai.'), experiment:'experiments.html#light'
        },
        seasons: {
            step:'03', label:copy('AXIS · DAYLIGHT','地轴 · 日照','EIXO · LUZ DO DIA','EJE · LUZ DIURNA','TRỤC QUAY · ÁNH SÁNG BAN NGÀY','AXE · DURÉE DU JOUR'),
            question:copy('What mainly causes the seasons in this model?','在这个模型中，四季主要由什么造成？','O que causa principalmente as estações neste modelo?','¿Qué causa principalmente las estaciones en este modelo?','Điều gì chủ yếu tạo ra các mùa trong mô hình này?','Qu’est-ce qui cause principalement les saisons dans ce modèle ?'),
            options:[['tilt',copy('Axial tilt','地轴倾角','Inclinação axial','Inclinación axial','Độ nghiêng trục','Inclinaison axiale')],['distance',copy('Distance from the Sun','日地距离','Distância ao Sol','Distancia al Sol','Khoảng cách tới Mặt Trời','Distance au Soleil')],['rotation',copy('Daily rotation','每日自转','Rotação diária','Rotación diaria','Tự quay hằng ngày','Rotation quotidienne')]], answer:'tilt',
            answerText:copy('The model answer is axial tilt. It changes the Sun’s angle and daylight length. Distance changes during the year are not the main cause.','模型答案是地轴倾角。它改变太阳入射角和白昼长度，日地距离变化不是主要原因。','A resposta do modelo é a inclinação axial. Ela muda o ângulo solar e a duração do dia. A distância não é a causa principal.','La respuesta del modelo es la inclinación axial. Cambia el ángulo solar y la duración del día. La distancia no es la causa principal.','Đáp án mô hình là độ nghiêng trục. Nó thay đổi góc chiếu và độ dài ban ngày. Khoảng cách không phải nguyên nhân chính.','La réponse du modèle est l’inclinaison axiale. Elle change l’angle solaire et la durée du jour. La distance n’est pas la cause principale.'), experiment:'experiments.html#seasons'
        },
        mass: {
            step:'04', label:copy('SOLAR MASS · ORBIT','太阳质量 · 轨道','MASSA SOLAR · ÓRBITA','MASA SOLAR · ÓRBITA','KHỐI LƯỢNG MẶT TRỜI · QUỸ ĐẠO','MASSE SOLAIRE · ORBITE'),
            question:copy('At {mass}× solar mass, what speed keeps this orbit circular?', '太阳质量变为原来的 {mass} 倍时，速度要变成几倍才能保持圆轨道？', 'Com {mass}× a massa solar, qual velocidade mantém a órbita circular?', 'Con {mass}× la masa solar, ¿qué velocidad mantiene circular la órbita?', 'Với khối lượng Mặt Trời gấp {mass} lần, vận tốc nào giữ quỹ đạo tròn?', 'Avec une masse solaire multipliée par {mass}, quelle vitesse maintient une orbite circulaire ?'),
            experiment:'experiments.html#mass'
        }
    };
    const STORAGE_KEY = 'solar-classroom-board-v2';
    const labels = {"lessons":["Lesson plans","备课资料","Planos de aula","Planes de clase","Kế hoạch bài học","Fiches de cours"],
        "practice":["Try a question","试一道题","Tentar uma questão","Prueba una pregunta","Thử trả lời","Une question"],
        "exercise":["Optional challenge","选做练习","Desafio opcional","Reto opcional","Thử thách tự chọn","Défi facultatif"],
        "share":["Copy link","复制链接","Copiar link","Copiar enlace","Sao chép liên kết","Copier le lien"],
        "reset":["Reset","重置","Redefinir","Restablecer","Đặt lại","Réinitialiser"],
        "circle":["Make circular","调成圆轨道","Circularizar","Órbita circular","Quỹ đạo tròn","Orbite circulaire"],
        "compare":["Original orbit","原始轨道","Órbita inicial","Órbita inicial","Quỹ đạo gốc","Orbite initiale"],
        "original":["Today","当前太阳","Hoje","Hoy","Hiện tại","Actuel"],
        "double":["2× mass","质量翻倍","Massa ×2","Masa ×2","Khối lượng ×2","Masse ×2"],
        "escape":["Escape","逃逸速度","Escape","Escape","Thoát ly","Évasion"],
        "numbers":["Orbital data","轨道数据","Dados da órbita","Datos orbitales","Dữ liệu quỹ đạo","Données orbitales"],
        "gravity":["Jump height","跳跃高度","Altura do salto","Altura del salto","Độ cao khi nhảy","Hauteur du saut"],
        "light":["Light travel time","光的旅行时间","Tempo de viagem da luz","Tiempo de viaje de la luz","Thời gian ánh sáng truyền đi","Trajet de la lumière"],
        "seasons":["Hours of daylight","白昼时长","Horas de luz","Horas de luz","Số giờ ban ngày","Durée du jour"],
        "mass":["Earth’s orbit","地球轨道","Órbita da Terra","Órbita de la Tierra","Quỹ đạo Trái Đất","Orbite de la Terre"]};
    const label = name => root.SiteLanguage.phrase(labels[name]);
    const state = { activity:'mass', activities:{}, model:{ mass:2, speed:1 } };
    function readLocal() {
        try {
            const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
            if (!saved || typeof saved !== 'object') return;
            if (saved.activities && typeof saved.activities === 'object') for (const key of Object.keys(activities)) if (saved.activities[key]) state.activities[key] = {
                prediction:String(saved.activities[key].prediction || ''), observation:String(saved.activities[key].observation || ''), evidence:String(saved.activities[key].evidence || '').slice(0,500)
            };
            if (Number.isFinite(saved.model?.mass)) state.model.mass=Math.min(3,Math.max(.1,saved.model.mass));
            if (Number.isFinite(saved.model?.speed)) state.model.speed=Math.min(2.5,Math.max(.3,saved.model.speed));
        } catch (_) { /* Storage may be disabled in private contexts. */ }
    }
    function saveLocal() {
        try { localStorage.setItem(STORAGE_KEY, JSON.stringify({activities:state.activities,model:state.model})); } catch (_) { /* Keep the lesson usable without storage. */ }
    }
    function restoreLink() {
        if (!location.hash.startsWith('#classroom=')) return;
        const params = new URLSearchParams(location.hash.slice(11));
        if (!Object.hasOwn(activities,params.get('activity'))) return;
        state.activity=params.get('activity');
        if (state.activity==='mass') {
            const mass=Number(params.get('mass') || 2), speed=Number(params.get('speed') || 1);
            if (Number.isFinite(mass)) state.model.mass=Math.round(Math.min(3,Math.max(.1,mass))*20)/20;
            if (Number.isFinite(speed)) state.model.speed=Math.round(Math.min(2.5,Math.max(.3,speed))*1000)/1000;
        }
    }
    function activeState() { return state.activities[state.activity] || (state.activities[state.activity] = {prediction:'',observation:'',evidence:''}); }
    function shareUrl() {
        const url=new URL(location.href); url.search='';
        url.searchParams.set('lang',language());
        const params=new URLSearchParams({activity:state.activity});
        if (state.activity==='mass') { params.set('mass',state.model.mass.toFixed(2)); params.set('speed',state.model.speed.toFixed(3).replace(/0$/,'')); }
        else for (const [key,value] of Object.entries(root.ClassroomScenes?.serialize?.() || {})) params.set(key,value);
        url.hash='classroom='+params.toString(); return url.href;
    }
    function setStatus(node, value, kind='notice') { node.textContent=value; node.dataset.state=kind; }
    function optionLabel(activity, value) { return text(activity.options.find(option => option[0] === value)?.[1]) || ''; }
    const number = value => new Intl.NumberFormat(SiteLanguage.tag(), {maximumFractionDigits:3}).format(value);
    function massOptions() {
        const m = state.model.mass;
        const correct = String(Math.sqrt(m));
        // Offer one exact circular speed and two alternatives. The velocity
        // slider is deliberately independent of a student's recorded choice.
        const values = m === 1 ? [.8,1,1.2] : [1,Math.sqrt(m),m];
        const activity = activities.mass;
        activity.answer = correct;
        activity.options = values.sort((a,b)=>a-b).map(v=>[String(v),{en:number(v)+'×'}]);
        const current = activeState();
        for (const field of ['prediction','observation']) {
            if (!activity.options.some(([v])=>v===current[field])) current[field]='';
        }
    }
    function render() {
        if (state.activity==='mass') massOptions();
        const key=state.activity, activity=activities[key], current=activeState(), lang=language();
        $('flow-step').textContent=activity.step; $('flow-label').textContent=text(activity.label,lang); $('flow-question').textContent=text(activity.question,lang).replace('{mass}',number(state.model.mass));
        for (const [id,label] of [['flow-prediction-label',ui.prediction],['flow-observation-label',ui.observation],['flow-evidence-label',ui.evidence]]) $(id).textContent=text(label,lang);
        $('flow-evidence').placeholder=text(ui.evidencePlaceholder,lang); $('flow-record').textContent=text(ui.record,lang); $('flow-verify').textContent=text(ui.verify,lang); $('flow-reveal').textContent=text(ui.reveal,lang); $('flow-experiment').textContent=text(ui.open,lang); $('flow-experiment').href='/experiments.html'+activity.experiment.slice(activity.experiment.indexOf('#'));
        document.querySelectorAll('[data-lab]').forEach(node=>node.textContent=label(node.dataset.lab));
        $('lab-name').textContent=label(key);
        $('class-controls').hidden = key==='mass';
        $('mass-stage').hidden = key!=='mass';
         $('flow-clear').textContent=text(ui.clear,lang); document.querySelector('.flow-share-card small').textContent=text(ui.classLinkOnly,lang);
        $('record-title').textContent=text(copy('Experiment notes','实验记录','Anotações do experimento','Notas del experimento','Ghi chép thí nghiệm','Carnet d’expérience'),lang);
        $('class-scene').hidden = key==='mass';
        $('classroom-flow').dataset.activity=key;
        for (const slider of [$('flow-mass-factor'),$('flow-mass-speed')]) {
            const v = slider.id==='flow-mass-factor' ? state.model.mass : state.model.speed;
            slider.style.setProperty('--fill', (v-slider.min) / (slider.max-slider.min) * 100 + '%');
            slider.setAttribute('aria-valuetext',number(v)+'×');
        }
        const fill=(id,value)=>{ const select=$(id); select.replaceChildren(new Option(text(copy('Choose…','请选择…','Escolha…','Elige…','Chọn…','Choisissez…'),lang),'',!value,!value)); for(const [key,label] of activity.options) select.add(new Option(text(label,lang),key,key===value,key===value)); };
        fill('flow-prediction',current.prediction); fill('flow-observation',current.observation); $('flow-evidence').value=current.evidence;
        const massPanel=$('flow-mass-model'); massPanel.hidden=key!=='mass';
        $('flow-mass-factor-label').textContent=text(ui.sunMass,lang); $('flow-mass-speed-label').textContent=text(ui.planetSpeed,lang);
        $('flow-mass-note').textContent=text(ui.massNote,lang); $('flow-mass-check').textContent=text(ui.checkSpeed,lang);
        $('flow-mass-factor').value=state.model.mass; $('flow-mass-speed').value=state.model.speed;
        $('flow-mass-factor-value').textContent=state.model.mass.toFixed(2)+'×'; $('flow-mass-speed-value').textContent=state.model.speed.toFixed(3).replace(/0$/,'')+'×';
        massPanel.querySelector('.flow-label').textContent=text(ui.modelParameters,lang);
        if ($('worksheet-mass-label')) {
            $('worksheet-mass-label').textContent=text(ui.massWorksheetLabel,lang); $('worksheet-mass-prompt').textContent=text(ui.massWorksheetPrompt,lang); $('worksheet-mass-hint').textContent=text(ui.massWorksheetHint,lang);
        }
        document.querySelectorAll('[data-flow-activity]').forEach(button=>{const selected=button.dataset.flowActivity===key;button.setAttribute('aria-selected',String(selected));button.tabIndex=selected?0:-1;});
        const status=$('flow-status'); if (!status.dataset.keep) setStatus(status,'');
        $('flow-model-status').textContent='';
        $('flow-share-status').textContent='';
        $('flow-address').hidden=true;
        $('flow-address').value='';
        root.ClassroomOrbitView?.render();
    }
    function saveInputs(persist = true) {
        const current=activeState(); current.prediction=$('flow-prediction').value; current.observation=$('flow-observation').value; current.evidence=$('flow-evidence').value.slice(0,500);
        if (state.activity==='mass') { state.model.mass=Number($('flow-mass-factor').value); state.model.speed=Number($('flow-mass-speed').value); }
        if (persist) saveLocal();
    }
    function verifyMass() {
        saveInputs();
        const expected=Math.sqrt(state.model.mass), delta=Math.abs(state.model.speed-expected);
        const format=number;
        const message=delta<=.0005 ? text(ui.speedCorrect).replace('{speed}',format(expected)).replace('{delta}',format(delta)) : text(ui.speedWrong).replace('{speed}',format(expected));
        setStatus($('flow-model-status'),message,delta<=.0005?'success':'error');
    }
    let trackExperiment = () => false;
    async function copyLink() {
        saveInputs();
        const value=shareUrl();
        try {
            await navigator.clipboard.writeText(value);
            setStatus($('flow-share-status'),text(ui.copied));
            // Count a share only after the browser confirms the copy. The
            // value itself is deliberately never sent to analytics.
            trackExperiment('share');
        } catch {
            const field=$('flow-address');
            field.value=value;
            field.hidden=false;
            field.select();
            setStatus($('flow-share-status'),text(ui.copyFailed));
        }
    }
    function setup() {
        readLocal(); restoreLink(); render();
        // Keep the classroom funnel on the shared allow-list. The fallback is
        // retained for older cached analytics.js files during a deployment.
        trackExperiment = (action) => {
            const key = 'experiment_' + state.activity + '_' + action;
            if (root.SiteAnalytics?.behaviorOnce) {
                return root.SiteAnalytics.behaviorOnce(key, 'experiment', action, {activity:state.activity,language:language()});
            }
            return root.SiteAnalytics?.trackOnce?.(key, 'experiment_use', {activity:state.activity,action});
        };
        const track = action => trackExperiment(action);
        track('open');
        function restoreView(){
            if (location.hash.startsWith('#classroom=')) {
                root.ClassroomScenes?.refresh();
                root.ClassroomScenes?.restore?.(new URLSearchParams(location.hash.slice(11)));
            }
            const target = location.hash.slice(1);
            if (['lessons','gravity','light','seasons','worksheet','practice'].includes(target)) {
                const node=$(target);
                const group = node.closest('details');
                if(group)group.open=true;
                node.scrollIntoView({block:'start'});
            }
        }
        restoreView();
        const expand = node => {
            node.open=true;
            node.scrollIntoView({block:'start'});
            node.querySelector('summary')?.focus({preventScroll:true});
        };
        $('notes-open').onclick=()=>expand($('practice'));
        $('teaching-open').onclick=()=>expand($('teaching'));
        for(const id of ['practice','teaching','handout']) $(id).addEventListener('toggle',e=>{if(e.currentTarget.open)track(id)});
        $('projector').addEventListener('click',()=>track('projector'));
        $('print-sheet').addEventListener('click',()=>track('print'));
        $('flow-copy').addEventListener('click',copyLink);
        function preset(mass,speed) {
            saveInputs(false);
            if(mass!==state.model.mass)activeState().prediction=activeState().observation='';
            state.model={mass,speed:Math.round(speed*1000)/1000};
            $('flow-status').dataset.keep='';
            render();
            saveLocal();
            track('preset');
        }
        for(const b of document.querySelectorAll('[data-case]'))b.onclick=()=>{
            if(b.dataset.case==='original')preset(1,1);
            else if(b.dataset.case==='double')preset(2,1);
            else preset(state.model.mass,Math.ceil(Math.sqrt(2*state.model.mass)*1000)/1000);
        };
        $('lab-circle').onclick=()=>preset(state.model.mass,Math.sqrt(state.model.mass));
        $('lab-reset').onclick=()=>{
            if(state.activity==='mass')preset(2,1);
            else root.ClassroomScenes?.reset?.();
            setStatus($('flow-share-status'),'');$('flow-address').hidden=true;
            track('reset');
        };
        $('class-controls').addEventListener('input',()=>{setStatus($('flow-share-status'),'');$('flow-address').hidden=true;});
        document.querySelector('.instruments').addEventListener('change',event=>{
            // Prediction/observation text fields are classroom work, not an
            // experiment adjustment. Only model controls enter this funnel.
            if (event.target.closest('#class-controls,#flow-mass-model,.presets')) track('adjust');
        });
        let wasOpen;
        root.addEventListener('beforeprint',()=>{wasOpen=$('handout').open;$('handout').open=true;});
        root.addEventListener('afterprint',()=>{$('handout').open=wasOpen;});
        document.querySelector('a[href="#worksheet"]').addEventListener('click',()=>{$('handout').open=true;});
        const tabs=[...document.querySelectorAll('[data-flow-activity]')];
        tabs.forEach(button=>button.addEventListener('click',()=>{saveInputs();state.activity=button.dataset.flowActivity;$('flow-status').dataset.keep='';render();track('select');}));
        document.querySelector('.flow-tabs').addEventListener('keydown',event=>{
            if (!['ArrowRight','ArrowDown','ArrowLeft','ArrowUp','Home','End'].includes(event.key)) return;
            event.preventDefault(); const current=tabs.indexOf(document.activeElement); let next=current;
            if (event.key==='Home') next=0; else if (event.key==='End') next=tabs.length-1; else next=(current+(event.key==='ArrowRight'||event.key==='ArrowDown'?1:-1)+tabs.length)%tabs.length;
            tabs[next].focus(); tabs[next].click();
        });
        ['flow-prediction','flow-observation','flow-evidence'].forEach(id=>$(id).addEventListener('input',()=>{saveInputs();$('flow-status').dataset.keep='';setStatus($('flow-status'),'');}));
        for (const id of ['flow-mass-factor','flow-mass-speed']) {
            $(id).addEventListener('input',()=>{
                $('flow-status').dataset.keep='';
                saveInputs(false);
                if (id==='flow-mass-factor') {
                    const current=activeState();
                    current.prediction=current.observation='';
                }
                render();
            });
            $(id).addEventListener('change',saveInputs);
        }
        $('flow-record').addEventListener('click',()=>{
            if (!$('flow-prediction').value) { $('flow-prediction').focus(); return; }
            saveInputs();
            setStatus($('flow-status'),text(ui.predictionSaved));
            $('flow-status').dataset.keep='1';
        });
        $('flow-verify').addEventListener('click',()=>{saveInputs();const current=activeState();if(!current.observation){setStatus($('flow-status'),text(ui.chooseObservation),'error');return;}setStatus($('flow-status'),current.observation===activities[state.activity].answer?text(ui.agrees):text(ui.tryAgain),current.observation===activities[state.activity].answer?'success':'error');$('flow-status').dataset.keep='1';});
        $('flow-reveal').addEventListener('click',()=>{const activity=activities[state.activity];const answer=state.activity==='mass' ? text(ui.massReveal).replace('{mass}',number(state.model.mass)).replace('{speed}',number(Math.sqrt(state.model.mass))) : text(ui.revealText)+': '+optionLabel(activity,activity.answer)+' — '+text(activity.answerText);setStatus($('flow-status'),answer,'success');$('flow-status').dataset.keep='1';});
        $('flow-mass-check').addEventListener('click',verifyMass);
        $('flow-clear').addEventListener('click',()=>{
            state.activities={};
            try { localStorage.removeItem(STORAGE_KEY); } catch { /* in memory only */ }
            history.replaceState(null,'',location.pathname+location.search);
            $('flow-status').dataset.keep='';
            render();
            setStatus($('flow-share-status'),text(ui.cleared));
        });
        root.addEventListener('site-language-change',()=>{$('flow-status').dataset.keep='';render();}); root.addEventListener('popstate',()=>{readLocal();restoreLink();$('flow-status').dataset.keep='';render();restoreView();});
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded',setup,{once:true}); else setup();
    root.ClassroomFlow={activities,state,shareUrl};
})(window);
