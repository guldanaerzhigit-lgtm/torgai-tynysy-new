// Қазақша Summernote аудармасы. Russian locale жүктелгеннен кейін тіркеледі.
const $ = (window as any).jQuery;

if ($?.summernote?.lang) {
  $.summernote.lang["kk-KZ"] = {
    font: {
      bold: "Қалың", italic: "Көлбеу", underline: "Асты сызылған",
      clear: "Пішімдеуді тазалау", height: "Жол биіктігі", name: "Қаріп",
      strikethrough: "Сызылған", subscript: "Төменгі индекс",
      superscript: "Жоғарғы индекс", size: "Қаріп өлшемі"
    },
    image: {
      image: "Сурет", insert: "Сурет енгізу", resizeFull: "Бастапқы өлшем",
      resizeHalf: "50%-ға кішірейту", resizeQuarter: "25%-ға кішірейту",
      floatLeft: "Сол жаққа орналастыру", floatRight: "Оң жаққа орналастыру",
      floatNone: "Орналасуын бастапқы күйге келтіру", shapeRounded: "Дөңгелектелген бұрыш",
      shapeCircle: "Шеңбер", shapeThumbnail: "Нобай", shapeNone: "Жақтаусыз",
      dragImageHere: "Суретті осында сүйреп әкеліңіз", dropImage: "Суретті осында қойыңыз",
      selectFromFiles: "Файлдан таңдау", maximumFileSize: "Файлдың ең үлкен өлшемі",
      maximumFileSizeError: "Файл өлшемі рұқсат етілген шектен асты",
      url: "Сурет сілтемесі", remove: "Суретті жою", original: "Түпнұсқа"
    },
    video: { video: "Бейне", videoLink: "Бейне сілтемесі", insert: "Бейне енгізу", url: "Бейне URL мекенжайы", providers: "(YouTube, Vimeo және басқа сервистер)" },
    link: {
      link: "Сілтеме", insert: "Сілтеме қосу", unlink: "Сілтемені алып тастау",
      edit: "Өңдеу", textToDisplay: "Көрсетілетін мәтін", url: "Өту мекенжайы",
      openInNewWindow: "Жаңа терезеде ашу", useProtocol: "Әдепкі протоколды пайдалану"
    },
    table: {
      table: "Кесте", addRowAbove: "Үстіне жол қосу", addRowBelow: "Астына жол қосу",
      addColLeft: "Сол жағына баған қосу", addColRight: "Оң жағына баған қосу",
      delRow: "Жолды жою", delCol: "Бағанды жою", delTable: "Кестені жою"
    },
    hr: { insert: "Көлденең сызық енгізу" },
    style: {
      style: "Мәтін стилі", p: "Қалыпты мәтін", blockquote: "Дәйексөз", pre: "Код",
      h1: "1-тақырып", h2: "2-тақырып", h3: "3-тақырып", h4: "4-тақырып",
      h5: "5-тақырып", h6: "6-тақырып"
    },
    lists: { unordered: "Маркерленген тізім", ordered: "Нөмірленген тізім" },
    options: { help: "Көмек", fullscreen: "Толық экран", codeview: "HTML кодын көру" },
    paragraph: {
      paragraph: "Абзац", outdent: "Шегіністі азайту", indent: "Шегіністі үлкейту",
      left: "Сол жаққа туралау", center: "Ортаға туралау", right: "Оң жаққа туралау",
      justify: "Ені бойынша туралау"
    },
    color: {
      recent: "Соңғы түс", more: "Басқа түстер", background: "Фон түсі",
      foreground: "Мәтін түсі", transparent: "Мөлдір", setTransparent: "Мөлдір ету",
      reset: "Қалпына келтіру", resetToDefault: "Әдепкі түске қайтару"
    },
    shortcut: {
      shortcuts: "Пернетақта тіркесімдері", close: "Жабу",
      textFormatting: "Мәтінді пішімдеу", action: "Әрекет",
      paragraphFormatting: "Абзацты пішімдеу", documentStyle: "Құжат стилі",
      extraKeys: "Қосымша пернелер"
    },
    help: {
      insertParagraph: "Жаңа абзац бастау",
      undo: "Соңғы әрекетті болдырмау", redo: "Болдырылмаған әрекетті қайталау",
      tab: "Тізімде келесі деңгейге өту", untab: "Тізімде алдыңғы деңгейге қайту",
      bold: "Мәтінді қалың ету", italic: "Мәтінді көлбеу ету",
      underline: "Мәтіннің астын сызу", strikethrough: "Мәтіннің үстінен сызу",
      removeFormat: "Мәтін пішімін тазалау",
      justifyLeft: "Сол жаққа туралау", justifyCenter: "Ортаға туралау",
      justifyRight: "Оң жаққа туралау", justifyFull: "Ені бойынша туралау",
      insertUnorderedList: "Маркерленген тізімді қосу/өшіру",
      insertOrderedList: "Нөмірленген тізімді қосу/өшіру",
      outdent: "Абзац шегінісін азайту", indent: "Абзац шегінісін үлкейту",
      formatPara: "Қалыпты абзац пішімін қолдану",
      formatH1: "1-тақырып стилін қолдану", formatH2: "2-тақырып стилін қолдану",
      formatH3: "3-тақырып стилін қолдану", formatH4: "4-тақырып стилін қолдану",
      formatH5: "5-тақырып стилін қолдану", formatH6: "6-тақырып стилін қолдану",
      insertHorizontalRule: "Көлденең сызық енгізу",
      "linkDialog.show": "Сілтеме қосу терезесін ашу"
    },
    history: { undo: "Болдырмау", redo: "Қайталау" },
    specialChar: { specialChar: "АРНАЙЫ ТАҢБАЛАР", select: "Арнайы таңбаны таңдаңыз" }
  };
}

export {};
