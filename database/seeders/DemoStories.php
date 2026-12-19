<?php

namespace Database\Seeders;

/**
 * Historias ficticias para la demo. Cada caso avanza visita a visita: ingreso, dos seguimientos y alta.
 * Usan el formato del editor de notas (## título, ### subtítulo, - lista, **negrita**).
 */
class DemoStories
{
    public const CASES = [
        'Medicina general' => [
            [
                "## Primera consulta: dolor de cabeza frecuente\n### Motivo\nDolor de cabeza casi a diario desde hace un mes, **peor al final de la tarde**.\n### Estado actual\nPresión arterial normal. Pasa más de ocho horas frente al computador y duerme cinco.\n### Objetivo\nReducir el dolor a **un episodio por semana** o menos.\n### Plan\n- Pausas de cinco minutos cada hora\n- Dormir al menos siete horas\n- Llevar un registro de los episodios",
                "## Seguimiento: dolor de cabeza\n### Evolución\nEl registro muestra **tres episodios por semana**, antes eran casi diarios. Hizo las pausas en el trabajo.\n### Pendiente\nEl sueño sigue en seis horas.\n### Plan\n- Fijar hora de acostarse\n- Revisión de la vista en optometría",
                "## Seguimiento: dolor de cabeza\n### Evolución\nUsa gafas nuevas para el computador y duerme siete horas. **Un solo episodio** desde la última visita.\n### Plan\n- Mantener pausas y horario de sueño\n- Próximo control para confirmar",
                "## Cierre del caso\n### Resultado\nSin dolor de cabeza en las últimas semanas. **Objetivo cumplido.**\n### Recomendación\n- Conservar los hábitos\n- Volver si reaparece o cambia el dolor",
            ],
            [
                "## Primera consulta: presión arterial alta\n### Motivo\nDos tomas elevadas en una jornada de salud de la empresa.\n### Estado actual\n**145/92** en consultorio. Consume mucha sal y no hace ejercicio. Sin otros síntomas.\n### Objetivo\nPresión por debajo de **130/85**.\n### Plan\n- Reducir sal y embutidos\n- Caminar 30 minutos, cinco días\n- Registrar la presión en casa",
                "## Seguimiento: presión arterial\n### Evolución\nPromedio en casa **138/88**. Camina tres días por semana y bajó la sal.\n### Plan\n- Completar los cinco días de caminata\n- Exámenes de laboratorio de control",
                "## Seguimiento: presión arterial\n### Evolución\nPromedio **132/84**. Laboratorios sin alteraciones. Bajó dos kilos.\n### Plan\nContinuar igual. Todavía no requiere medicamento.",
                "## Control de mantenimiento\n### Resultado\nPromedio **126/80**. **Objetivo cumplido** solo con cambios de hábitos.\n### Recomendación\n- Seguir registrando una vez por semana\n- Control periódico",
            ],
            [
                "## Primera consulta: acidez y molestia abdominal\n### Motivo\nArdor en la boca del estómago después de comer, desde hace tres semanas.\n### Estado actual\nAbdomen sin dolor a la palpación. Toma **café varias veces al día** y cena tarde.\n### Objetivo\nPasar la semana sin ardor nocturno.\n### Plan\n- Reducir café y comidas irritantes\n- Cenar dos horas antes de acostarse\n- Protector gástrico por dos semanas",
                "## Seguimiento: acidez\n### Evolución\n**Mucho menos ardor.** Solo dos noches con molestia, ambas tras cenar tarde.\n### Plan\n- Completar el medicamento\n- Mantener horarios de comida",
                "## Seguimiento: acidez\n### Evolución\nTerminó el medicamento hace días y **no ha vuelto el ardor**. Toma un café al día.\n### Plan\nSuspender el protector y observar.",
                "## Cierre del caso\n### Resultado\nSin síntomas sin medicamento. **Objetivo cumplido.**\n### Recomendación\nConsultar si hay dolor intenso, vómito o pérdida de peso.",
            ],
            [
                "## Primera consulta: dificultad para dormir\n### Motivo\nTarda más de una hora en dormirse desde que cambió de trabajo.\n### Estado actual\nUsa el celular en la cama y despierta con cansancio. Ánimo estable.\n### Objetivo\nDormirse en **menos de 30 minutos**.\n### Plan\n- Sin pantallas una hora antes\n- Misma hora para levantarse todos los días\n- Diario de sueño",
                "## Seguimiento: sueño\n### Evolución\nTarda unos **40 minutos**. Cumple el horario, pero sigue con el celular algunas noches.\n### Plan\n- Dejar el cargador fuera de la habitación\n- Ejercicios de respiración",
                "## Seguimiento: sueño\n### Evolución\nSe duerme en **25 minutos** la mayoría de las noches y amanece con más energía.\n### Plan\nMantener la rutina.",
                "## Cierre del caso\n### Resultado\nSueño continuo y sin cansancio diurno. **Objetivo cumplido.**",
            ],
        ],
        'Fisioterapia' => [
            [
                "## Valoración inicial: dolor lumbar\n### Motivo\nDolor en la parte baja de la espalda tras **levantar una caja pesada**.\n### Estado actual\nDolor 7 de 10 al agacharse. Sin dolor irradiado a las piernas.\n### Objetivo\nVolver a cargar peso sin dolor.\n### Plan\n- Calor local\n- Movilidad suave dos veces al día\n- Evitar cargas por ahora",
                "## Sesión de seguimiento: espalda\n### Evolución\nDolor **4 de 10**. Ya se agacha con menos cuidado.\n### Trabajo de hoy\n- Terapia manual\n- Activación de abdomen y glúteos",
                "## Sesión de seguimiento: espalda\n### Evolución\nDolor **2 de 10**, solo al final del día.\n### Trabajo de hoy\n- Fortalecimiento progresivo\n- Técnica para levantar objetos",
                "## Alta de fisioterapia\n### Resultado\nSin dolor y levanta peso con buena técnica. **Objetivo cumplido.**\n### En casa\nRutina de fortalecimiento tres veces por semana.",
            ],
            [
                "## Valoración inicial: esguince de tobillo\n### Motivo\nSe dobló el **tobillo derecho** jugando fútbol.\n### Estado actual\nInflamación y dolor al apoyar. Camina con cojera.\n### Objetivo\nVolver a jugar sin inestabilidad.\n### Plan\n- Hielo y pierna elevada\n- Tobillera para caminar\n- Movilidad sin dolor",
                "## Sesión de seguimiento: tobillo\n### Evolución\nMenos inflamación. **Apoya sin cojear** en trayectos cortos.\n### Trabajo de hoy\n- Ejercicios con banda elástica\n- Equilibrio en dos pies",
                "## Sesión de seguimiento: tobillo\n### Evolución\nSin dolor al caminar. Sostiene el equilibrio en un pie **20 segundos**.\n### Trabajo de hoy\n- Saltos suaves\n- Cambios de dirección",
                "## Alta de fisioterapia\n### Resultado\nFuerza y equilibrio iguales en ambos pies. **Puede volver a jugar.**\n### En casa\nEquilibrio en un pie como parte del calentamiento.",
            ],
            [
                "## Valoración inicial: dolor de cuello\n### Motivo\nRigidez y dolor en cuello y hombros por **trabajo de oficina**.\n### Estado actual\nGiro de la cabeza limitado hacia la izquierda. Dolor 6 de 10.\n### Objetivo\nMovilidad completa y jornada sin dolor.\n### Plan\n- Ajustar altura de la pantalla\n- Estiramientos cada dos horas",
                "## Sesión de seguimiento: cuello\n### Evolución\nDolor **4 de 10**. Subió la pantalla y hace los estiramientos.\n### Trabajo de hoy\n- Liberación de la musculatura\n- Ejercicios de postura",
                "## Sesión de seguimiento: cuello\n### Evolución\n**Giro completo** hacia ambos lados. Molestia leve ocasional.\n### Trabajo de hoy\nFortalecimiento de la parte alta de la espalda.",
                "## Alta de fisioterapia\n### Resultado\nTermina la jornada sin dolor. **Objetivo cumplido.**\n### En casa\n- Pausas activas\n- Remo con banda dos veces por semana",
            ],
            [
                "## Valoración inicial: dolor de rodilla\n### Motivo\nDolor al **subir escaleras** y después de trotar.\n### Estado actual\nSin inflamación. Debilidad de cadera y muslo.\n### Objetivo\nTrotar 5 km sin dolor.\n### Plan\n- Suspender el trote por ahora\n- Bicicleta suave\n- Fortalecimiento de cadera",
                "## Sesión de seguimiento: rodilla\n### Evolución\nSube escaleras con **menos dolor**.\n### Trabajo de hoy\n- Sentadilla parcial\n- Puente de glúteos",
                "## Sesión de seguimiento: rodilla\n### Evolución\nSin dolor en escaleras. Inicia **trote de 2 km** sin molestias.\n### Plan\nAumentar la distancia poco a poco.",
                "## Alta de fisioterapia\n### Resultado\nCompleta **5 km sin dolor**. Objetivo cumplido.\n### En casa\nFuerza de piernas dos veces por semana.",
            ],
        ],
        'Odontología' => [
            [
                "## Primera consulta: sensibilidad dental\n### Motivo\nDolor breve al tomar **bebidas frías**.\n### Estado actual\nEncías retraídas en premolares. Cepillado fuerte con cerdas duras. Sin caries.\n### Objetivo\nTomar frío sin molestia.\n### Plan\n- Cepillo suave\n- Crema para sensibilidad\n- Aplicación de flúor",
                "## Control: sensibilidad\n### Evolución\n**Menos molestia** con el frío. Cambió de cepillo.\n### Hoy\nSegunda aplicación de flúor y repaso de técnica de cepillado.",
                "## Control: sensibilidad\n### Evolución\nSolo molestia leve con helado.\n### Plan\nContinuar con la crema y cepillado suave.",
                "## Cierre del caso\n### Resultado\nSin sensibilidad. Encías estables. **Objetivo cumplido.**\n### Recomendación\nLimpieza y revisión periódica.",
            ],
            [
                "## Primera consulta: encías que sangran\n### Motivo\nSangrado al cepillarse desde hace varias semanas.\n### Estado actual\n**Gingivitis** con cálculo en dientes inferiores. No usa seda dental.\n### Objetivo\nEncías sanas, sin sangrado.\n### Plan\n- Limpieza profesional por partes\n- Seda dental cada noche",
                "## Control: encías\n### Evolución\nSangra **mucho menos**. Usa seda casi todos los días.\n### Hoy\nLimpieza de la zona inferior.",
                "## Control: encías\n### Evolución\nEncías sin inflamación. Sangrado solo en un punto.\n### Plan\nReforzar la limpieza entre molares.",
                "## Cierre del tratamiento\n### Resultado\n**Sin sangrado** ni cálculo. Objetivo cumplido.\n### Recomendación\nLimpieza de mantenimiento periódica.",
            ],
            [
                "## Primera consulta: caries en molar\n### Motivo\nMolestia al masticar del lado izquierdo.\n### Estado actual\n**Caries en un molar inferior**, sin compromiso del nervio.\n### Objetivo\nConservar el diente y masticar sin dolor.\n### Plan\n- Retirar la caries y restaurar\n- Revisar el resto de la boca",
                "## Control: restauración\n### Procedimiento\nRestauración en resina terminada en la visita anterior.\n### Evolución\nSin dolor. Mordida **ajustada hoy** porque sentía un punto alto.",
                "## Control: restauración\n### Evolución\nMastica con normalidad por ambos lados.\n### Hoy\nPulido y aplicación de flúor.",
                "## Cierre del caso\n### Resultado\nRestauración en buen estado. **Objetivo cumplido.**\n### Recomendación\n- Menos bebidas azucaradas\n- Revisión periódica",
            ],
            [
                "## Primera consulta: apretar los dientes\n### Motivo\nDolor en la mandíbula al despertar.\n### Estado actual\n**Desgaste en los dientes** y tensión muscular. Coincide con semanas de estrés.\n### Objetivo\nAmanecer sin dolor y detener el desgaste.\n### Plan\n- Placa de descanso nocturna\n- Calor en la mandíbula",
                "## Control: placa nocturna\n### Entrega\nPlaca adaptada y ajustada.\n### Indicaciones\n- Usarla todas las noches\n- Lavarla a diario",
                "## Control: mandíbula\n### Evolución\n**Menos dolor** al despertar. Usa la placa casi todas las noches.\n### Hoy\nAjuste pequeño en un lado.",
                "## Cierre del caso\n### Resultado\nSin dolor matutino y sin desgaste nuevo. **Objetivo cumplido.**\n### Recomendación\nSeguir con la placa y revisarla en cada control.",
            ],
        ],
    ];

    public const MAINTENANCE = "## Control de mantenimiento\n### Estado actual\nSe mantiene lo logrado en el tratamiento, **sin molestias nuevas**.\n### Plan\nContinuar con las recomendaciones y volver si algo cambia.";

    /** La nota de la visita número $visit (desde 0) de un paciente con este especialista. */
    public static function note(string $specialty, int $patient, int $visit): string
    {
        $cases = self::CASES[$specialty];

        return $cases[$patient % count($cases)][$visit] ?? self::MAINTENANCE;
    }
}
