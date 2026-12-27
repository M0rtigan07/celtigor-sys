/** Contenido del profesor de salud. Primeros auxilios según las guías ERC 2025 (adultos).
 *  En cada pregunta, la PRIMERA opción es la correcta (se barajan al mostrarlas). */
(function (global) {
  'use strict';
  const q = s => { const [ask, why, ...options] = s.split('|'); return { ask, why, options }; };
  const L = (title, points, ...questions) => ({ title, points, questions: questions.map(q) });
  global.CeltigorMedicina = { LEVELS: [
    { name: 'Primeros auxilios vitales', lessons: [
      L('Parada cardíaca y RCP (adulto)', ['Comprueba tu seguridad. Si no responde y no respira con normalidad (boquear no es respirar), es una parada.', 'Llama al 112 con el altavoz y pide un desfibrilador (DEA).', 'Compresiones en el centro del pecho: 5 a 6 cm de profundidad, 100 a 120 por minuto.', 'Si sabes ventilar: 30 compresiones y 2 ventilaciones. Si no, compresiones sin parar.', 'Enciende el DEA y sigue sus instrucciones.'],
        '¿Qué ritmo de compresiones es correcto?|Entre 100 y 120 por minuto.|100 a 120 por minuto|60 a 70 por minuto|160 a 180 por minuto',
        'No responde y solo boquea. ¿Qué haces?|Boquear no es respirar con normalidad.|Llamar al 112 y empezar RCP|Ponerlo de lado y esperar|Darle agua',
        '¿Qué profundidad deben tener en un adulto?|Entre 5 y 6 cm, dejando que el pecho vuelva a subir.|5 a 6 cm|1 a 2 cm|9 a 10 cm'),
      L('Atragantamiento (adulto)', ['Si tose con fuerza, anímale a seguir tosiendo y vigila.', 'Si no puede toser, hablar o respirar: hasta 5 golpes en la espalda, entre los omóplatos.', 'Si no sale: hasta 5 compresiones abdominales. Alterna 5 y 5 y llama al 112.', 'Embarazadas o si no puedes rodearle: compresiones en el pecho en lugar de abdominales.', 'Si pierde el conocimiento, empieza RCP. Con bebés y niños hay diferencias: fórmate aparte.'],
        'Se atraganta pero tose con fuerza. ¿Qué haces?|La tos eficaz es lo que mejor expulsa el objeto.|Animarle a toser y vigilar|Compresiones abdominales ya|Meter los dedos a ciegas',
        'No puede toser ni hablar. ¿Qué va primero?|Primero golpes en la espalda.|5 golpes en la espalda|5 compresiones abdominales|Tumbarlo boca arriba',
        'Después de una maniobra abdominal que ha funcionado…|Puede causar lesiones internas.|Debe valorarle un sanitario|No hace falta nada más|Debe hacer ejercicio')] },
    { name: 'Urgencias frecuentes', lessons: [
      L('Hemorragias, quemaduras y convulsiones', ['Sangrado grave: presión firme y directa, y 112. Torniquete en un brazo o pierna si la vida corre peligro.', 'Quemadura: agua corriente fresca unos 20 minutos. Sin hielo, pasta de dientes ni reventar ampollas.', 'Convulsión: aparta objetos, protege la cabeza, no metas nada en la boca. 112 si dura más de 5 minutos.'],
        'Quemadura con agua hirviendo. ¿Qué haces?|El agua fresca frena el daño.|Agua corriente fresca unos 20 minutos|Hielo directo|Pasta de dientes',
        'Una herida sangra mucho.|La presión directa es lo primero.|Presionar con firmeza y llamar al 112|Lavarla con alcohol|Levantarla y esperar',
        'Durante una convulsión nunca debes…|Puedes causar lesiones en la boca o las vías respiratorias.|Meter algo en la boca|Proteger la cabeza|Mirar cuánto dura'),
      L('Ictus, infarto y alergia grave', ['Ictus: cara torcida, un brazo sin fuerza o habla rara. Llama al 112 y anota la hora de inicio.', 'Infarto: dolor u opresión en el pecho, sudor, falta de aire. 112, reposo y no conducir al hospital.', 'Anafilaxia: adrenalina autoinyectable en la cara externa del muslo y 112. Segunda dosis a los 5 minutos si no mejora.'],
        'La boca se le tuerce y habla raro.|Cada minuto cuenta en el ictus.|Llamar al 112 y anotar la hora|Esperar a que se le pase|Acostarlo a dormir',
        '¿Dónde se pone el autoinyector de adrenalina?|En el músculo externo del muslo.|Cara externa del muslo|En el abdomen|En el cuello',
        'Dolor opresivo en el pecho desde hace 10 minutos.|El equipo del 112 puede tratar por el camino.|Llamar al 112|Que conduzca a urgencias|Que suba escaleras')] },
    { name: 'El cuerpo y la prevención', lessons: [
      L('Constantes vitales (adulto en reposo)', ['Frecuencia cardíaca: 60 a 100 latidos por minuto.', 'Respiración: 12 a 20 por minuto. Saturación de oxígeno habitual: 95 a 100 %.', 'Tensión alta en consulta: 140/90 o más, confirmada en varias medidas.', 'Son orientativas: cambian con la edad, la forma física y las enfermedades.'],
        '¿Cuál es una frecuencia cardíaca habitual?|De 60 a 100 en reposo.|75 latidos por minuto|160 latidos por minuto|25 latidos por minuto',
        '¿Qué respiración es habitual?|De 12 a 20 por minuto.|16 por minuto|40 por minuto|4 por minuto',
        'Una sola tensión de 145/92…|Hacen falta varias medidas.|Hay que repetirla otros días|Confirma hipertensión|Es una tensión baja'),
      L('Higiene, vacunas y antibióticos', ['El lavado de manos con agua y jabón dura de 40 a 60 segundos.', 'Los antibióticos no sirven contra virus como el del resfriado o la gripe.', 'Las vacunas preparan las defensas antes de la enfermedad.'],
        '¿Sirven los antibióticos para un resfriado?|Actúan contra bacterias, no virus.|No|Sí, siempre|Sí, a media dosis',
        '¿Cuánto dura un buen lavado con jabón?|40 a 60 segundos.|40 a 60 segundos|5 segundos|10 minutos',
        '¿Qué hace una vacuna?|Entrena al sistema inmunitario.|Prepara las defensas|Mata bacterias como un antibiótico|Baja la fiebre')] },
    { name: 'Sistema sanitario', lessons: [
      L('A quién acudir', ['112: emergencias. En varias comunidades, 061 para urgencias sanitarias.', 'Atención primaria (centro de salud): problemas no urgentes, seguimiento y prevención.', 'Urgencias: lo que no puede esperar. 024: atención a la conducta suicida.', 'Intoxicaciones: Instituto Nacional de Toxicología, 915 620 420.'],
        'Revisión de una medicación habitual.|Es seguimiento: primaria.|Centro de salud|Urgencias del hospital|112',
        'Alguien ha tragado un producto de limpieza y está consciente.|Te dirán qué hacer. Si está grave, 112.|Llamar a Toxicología|Provocarle el vómito|Esperar a mañana',
        '¿Qué número atiende la conducta suicida en España?|El 024, gratuito y a todas horas.|024|010|016'),
      L('Derechos del paciente y triaje', ['Consentimiento informado: decides tras recibir información comprensible y puedes negarte.', 'Tus datos de salud son confidenciales.', 'El triaje ordena por gravedad, no por orden de llegada.'],
        '¿Cómo se atiende en urgencias?|Primero lo más grave.|Según la gravedad|Por orden de llegada|Por edad siempre',
        '¿Puede un paciente rechazar un tratamiento?|Es la norma general, con pocas excepciones.|Sí, tras ser informado|No, nunca|Solo si paga',
        '¿Quién puede ver tu historia clínica?|Solo quien lo necesita para atenderte o está autorizado.|Los profesionales que te atienden|Cualquier empleado del centro|Tu empresa')] },
  ], CASES: [
    ['Caso: desplome en el parque', ['Un hombre cae al suelo delante de ti. La zona es segura. ¿Primer paso?|Primero comprueba si responde y respira.|Comprobar si responde y respira|Echarle agua|Buscar su cartera', 'No responde y no respira con normalidad.|Ayuda y desfibrilador cuanto antes.|Llamar al 112 y pedir un DEA|Esperar un minuto|Sentarlo', 'Llega el DEA.|El aparato guía cada paso.|Encenderlo y seguir sus instrucciones|Esperar a la ambulancia sin usarlo|Parar la RCP definitivamente']],
    ['Caso: cena familiar', ['Tu tía deja de hablar, con la mirada torcida hacia un lado de la cara y un brazo flojo.|Son señales de ictus.|Sospechar un ictus y llamar al 112|Darle una aspirina|Acostarla hasta mañana', 'Te preguntan cuándo empezó.|La hora condiciona el tratamiento.|Doy la hora exacta de inicio|Digo que no importa|Espero a ver si mejora', 'Tiene sed mientras esperáis.|Puede tragar mal y atragantarse.|No darle comida ni bebida|Darle un vaso grande de agua|Darle un café']],
    ['Caso: resfriado en casa', ['Un amigo con mocos y tos leve pide el antibiótico que te sobró.|Son víricos casi siempre y nunca se comparten.|No compartirlo y explicar por qué|Dárselo|Darle el doble', '¿Cómo evitas contagiarte?|Las manos transmiten mucho.|Lavado de manos y ventilar|Compartir vaso|Tomar antibiótico preventivo', 'Ahora le cuesta respirar.|Es un signo de alarma.|Buscar atención urgente|Esperar una semana|Abrigarlo más']],
    ['Caso: sala de urgencias', ['Llegaste antes que un paciente con dolor de pecho, y lo pasan primero.|El triaje prioriza la gravedad.|Es correcto por gravedad|Exiges pasar antes|Es un error seguro', 'Un vecino te pregunta qué tenía ese paciente.|La salud de otros es confidencial.|No comentar nada|Contarlo todo|Publicarlo', 'Te proponen una prueba y no la entiendes.|Tienes derecho a información clara.|Pedir que te lo expliquen antes de decidir|Firmar sin leer|Irte sin avisar']],
  ].map(([title, steps]) => ({ title, steps: steps.map(q) })) };
})(window);
