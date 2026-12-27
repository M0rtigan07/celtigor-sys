/** Niveles y lecciones del profesor de inglés. Cada lección: [título, explicación, [[inglés, castellano]]]. */
(function (global) {
  'use strict';
  const L = (title, tip, ...pairs) => [title, tip, pairs.map(p => p.split('|'))];
  global.CeltigorIngles = global.CeltigorIngles || {};
  global.CeltigorIngles.LEVELS = [
    { id: 'A1', name: 'Básico', lessons: [
      L('Presentarte', 'La edad y el origen van con "to be": I am thirty, I am from Spain.', 'Hi, my name is Alex.|Hola, me llamo Alex.', 'I am from Spain.|Soy de España.', 'Nice to meet you.|Encantado de conocerte.', 'I work as a developer.|Trabajo de programador.'),
      L('En el restaurante', '"I would like" es más educado que "I want".', 'I would like a glass of water, please.|Querría un vaso de agua, por favor.', 'Could we have the menu?|¿Nos trae la carta?', 'What do you recommend?|¿Qué nos recomienda?', 'Can I have the bill, please?|¿Me trae la cuenta, por favor?'),
      L('Sonidos difíciles', 'En "th" la lengua toca los dientes. Alarga la i de "sheep" y acorta la de "ship".', 'I think this is the third Thursday.|Creo que este es el tercer jueves.', 'The sheep are on the ship.|Las ovejas están en el barco.', 'She lives in a very big village.|Vive en un pueblo muy grande.', 'The student stopped in the street.|El estudiante se paró en la calle.')] },
    { id: 'A2', name: 'Elemental', lessons: [
      L('Pedir direcciones', 'Orden de la pregunta: interrogativo, auxiliar, sujeto y verbo.', 'Excuse me, where is the station?|Perdone, ¿dónde está la estación?', 'How do I get to the city centre?|¿Cómo llego al centro?', 'Turn left at the corner.|Gira a la izquierda en la esquina.', 'Is it far from here?|¿Está lejos de aquí?'),
      L('Pasado simple', 'Los verbos regulares añaden -ed. Con "did", el verbo vuelve a su forma base.', 'Yesterday I worked from home.|Ayer trabajé desde casa.', 'I went to the beach last weekend.|Fui a la playa el fin de semana pasado.', 'Did you see the movie?|¿Viste la película?', 'I did not have time.|No tuve tiempo.'),
      L('Planes', '"Going to" expresa un plan ya decidido.', 'I am going to study tonight.|Voy a estudiar esta noche.', 'What are you doing this weekend?|¿Qué vas a hacer este fin de semana?', 'We are meeting at seven.|Hemos quedado a las siete.', 'I will call you later.|Te llamo luego.')] },
    { id: 'B1', name: 'Intermedio', lessons: [
      L('En el trabajo', '"I have been working" indica algo que empezó antes y sigue.', 'I have been working on this project for two weeks.|Llevo dos semanas trabajando en este proyecto.', 'Could you send me the file?|¿Podrías enviarme el archivo?', 'I think there is a bug in the code.|Creo que hay un error en el código.', 'Let us have a meeting tomorrow.|Hagamos una reunión mañana.'),
      L('Experiencias', 'El presente perfecto habla de experiencias sin decir cuándo.', 'Have you ever been to London?|¿Has estado alguna vez en Londres?', 'I have never tried sushi.|Nunca he probado el sushi.', 'I have just finished.|Acabo de terminar.', 'She has already left.|Ella ya se ha ido.'),
      L('Primer condicional', 'If + presente, will + verbo: algo posible.', 'If it rains, I will stay at home.|Si llueve, me quedaré en casa.', 'If you help me, we will finish today.|Si me ayudas, terminaremos hoy.', 'I will tell him if I see him.|Se lo diré si lo veo.', 'What will you do if you fail?|¿Qué harás si suspendes?')] },
    { id: 'B2', name: 'Intermedio alto', lessons: [
      L('Segundo condicional', 'If + pasado, would + verbo: algo imaginario.', 'If I had more time, I would travel.|Si tuviera más tiempo, viajaría.', 'What would you do in my place?|¿Qué harías en mi lugar?', 'If I were you, I would accept.|Yo en tu lugar aceptaría.', 'I would not do that if I were you.|Yo que tú no haría eso.'),
      L('Voz pasiva', 'be + participio, cuando importa la acción y no quién la hace.', 'The app was released last month.|La aplicación se publicó el mes pasado.', 'The server is being updated.|Se está actualizando el servidor.', 'My car has been stolen.|Me han robado el coche.', 'It will be done by Friday.|Estará hecho para el viernes.'),
      L('Opinar y debatir', 'Suaviza el desacuerdo antes de dar tu opinión.', 'In my opinion, it is worth it.|En mi opinión, merece la pena.', 'I see your point, but I disagree.|Te entiendo, pero no estoy de acuerdo.', 'It depends on the situation.|Depende de la situación.', 'I could not agree more.|No podría estar más de acuerdo.')] },
    { id: 'C1', name: 'Avanzado', lessons: [
      L('Inversión enfática', 'Tras "never", "hardly" o "not only" al principio, se invierte el orden.', 'Never have I seen such a mess.|Jamás he visto semejante desastre.', 'Not only is it fast, but it is also free.|No solo es rápido, sino que además es gratis.', 'Hardly had I arrived when it started.|Apenas había llegado cuando empezó.', 'Under no circumstances should you share it.|Bajo ningún concepto debes compartirlo.'),
      L('Expresiones idiomáticas', 'No se traducen palabra por palabra.', 'Let us call it a day.|Dejémoslo por hoy.', 'That is a piece of cake.|Eso está chupado.', 'I am under the weather.|Estoy un poco pachucho.', 'We are on the same page.|Estamos de acuerdo.'),
      L('Hipótesis pasadas', 'Would have + participio para lo que no llegó a ocurrir.', 'If I had known, I would have told you.|Si lo hubiera sabido, te lo habría dicho.', 'You should have asked for help.|Deberías haber pedido ayuda.', 'It must have been a mistake.|Debe de haber sido un error.', 'I wish I had studied more.|Ojalá hubiera estudiado más.')] },
  ];
})(window);
