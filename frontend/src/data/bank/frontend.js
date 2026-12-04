export const frontendTopics = [
  {
    id: 'render',
    role: 'frontend',
    title: '浏览器渲染与性能',
    tags: ['渲染流水线', '重排', '首屏'],
    sourceName: 'MDN · 浏览器如何工作',
    source: 'https://developer.mozilla.org/zh-CN/docs/Web/Performance/How_browsers_work',
    questions: [
      { id: 'fe-url', prompt: '输入网址到首屏出现，中间大致经过哪些阶段？', explanation: '域名解析、建立连接与安全握手、发出请求并接收响应，然后解析 HTML 构建文档树，结合样式构建样式树，布局计算位置，绘制并合成上屏。' },
      { id: 'fe-reflow', prompt: '改一个元素的宽度和改它的颜色，浏览器付出的代价一样吗？', explanation: '不一样。几何属性变化要重新布局并重绘，颜色变化只重绘。用变换和透明度做动画可以只走合成阶段，开销最小。' },
      { id: 'fe-script', prompt: '脚本标签为什么建议放底部或者加延迟属性？', explanation: '普通脚本会中断 HTML 解析去下载并执行。放底部让内容先渲染；延迟属性表示解析完再按顺序执行，异步属性表示下载完就执行、不保证顺序。' },
      { id: 'fe-critical', prompt: '优化首屏，最该先动哪里？', explanation: '减少阻塞渲染的资源：内联关键样式、异步加载其余脚本、给图片预留尺寸避免抖动，再配合预连接和按需加载把首屏依赖压到最少。' },
      { id: 'fe-key', prompt: '列表渲染为什么要给稳定且唯一的值作为键？', explanation: '更新时靠键判断哪些节点可以复用。用下标当键，插入或删除会让身份错位，导致状态挂到错误元素上并产生多余重建。' },
      { id: 'fe-delegate', prompt: '事件委托省下的到底是什么？', explanation: '省掉给每个子元素绑定监听器的内存和初始化开销，动态新增的元素也自动生效。代价是事件冒泡路径上的判断，且不冒泡的事件用不了。' },
      { id: 'fe-cors', prompt: '同源策略具体限制了哪些操作？', explanation: '限制了脚本读取跨源响应内容、以及默认不发送跨源凭证。它不阻止请求发出，所以写操作照样能到达服务端，接口侧的防护不能省。' },
      { id: 'fe-storage', prompt: '本地存储和 IndexedDB 该怎么选？', explanation: '本地存储接口同步，读写会阻塞主线程，只适合少量简单配置；结构化的大数据、需要索引查询的场景用 IndexedDB，它异步且容量更大。' },
      { id: 'fe-blank', prompt: '页面白屏排障，你按什么顺序看？', explanation: '先看网络面板有没有失败或超时的关键资源，再看控制台报错，然后确认首屏依赖的接口是否慢，最后排查是否有渲染阻塞和脚本异常中断执行。' }
    ]
  },
  {
    id: 'jsbase',
    role: 'frontend',
    title: 'JavaScript 基础',
    tags: ['原型链', 'this', '闭包'],
    sourceName: 'MDN · 原型链',
    source: 'https://developer.mozilla.org/zh-CN/docs/Web/JavaScript/Guide/Inheritance_and_the_prototype_chain',
    questions: [
      { id: 'js-proto', prompt: '访问一个对象上不存在的属性，引擎怎么找到它？', explanation: '先在对象自身找，找不到就沿着它的原型向上逐级查找，直到原型为空的顶层。整条链都没有才返回未定义。' },
      { id: 'js-this', prompt: 'this 的绑定优先级，哪个最高？', explanation: '用 new 调用时最高，其次是显式绑定，然后是方法调用，最后是默认绑定。箭头函数不参与这套规则，它捕获定义位置的 this。' },
      { id: 'js-closure-leak', prompt: '闭包一定会造成内存泄漏吗？', explanation: '不一定。闭包让外部变量在函数返回后继续存活，如果这个函数本身被长期持有就会泄漏。常见的是定时器和事件监听没解绑、回调里引用了大对象。' },
      { id: 'js-var-let', prompt: 'var 和 let 在实际行为上最大的差别是什么？', explanation: '作用域不同：var 是函数级且会提升为未定义，let 是块级且存在暂时性死区，在声明前访问直接报错。这类错误能更早暴露问题。' },
      { id: 'js-loop-order', prompt: '一段同步代码里既有定时器又有 Promise 回调，执行顺序怎么定？', explanation: '先跑完所有同步代码，然后清空微任务队列，再取一个宏任务执行，之后又清空微任务。Promise 回调是微任务，定时器是宏任务。' },
      { id: 'js-promise-micro', prompt: '为什么 Promise 的回调被设计成微任务？', explanation: '微任务在当前任务结束、渲染之前集中执行，既保证回调尽快运行，又不会像宏任务那样被插队到渲染之后，避免界面更新滞后。' },
      { id: 'js-deepcopy', prompt: '自己写深拷贝，最容易漏掉哪些情况？', explanation: '循环引用会无限递归，日期、正则、映射、集合需要各自处理，函数无法拷贝，还要保留原型链。实际项目里优先用成熟工具或结构化克隆。' },
      { id: 'js-eq', prompt: '双等号在不同类型之间比较时发生了什么？', explanation: '会先做隐式转换：对象转原始值，再倾向于统一转成数字比较，所以空数组可能等于零、空字符串可能等于零。这类陷阱是建议只用三等号的原因。' },
      { id: 'js-debounce', prompt: '防抖和节流分别在什么场景下用？', explanation: '防抖是等操作停止一段时间后才执行，适合搜索输入、窗口缩放结束；节流是固定频率执行一次，适合滚动监听、拖拽这类需要持续反馈的场景。' }
    ]
  },
  {
    id: 'css',
    role: 'frontend',
    title: 'CSS 布局与盒模型',
    tags: ['盒模型', 'Flex', 'BFC'],
    sourceName: 'MDN · CSS 盒模型',
    source: 'https://developer.mozilla.org/zh-CN/docs/Web/CSS/CSS_box_model/Introduction_to_the_CSS_box_model',
    questions: [
      { id: 'css-boxmodel', prompt: '标准盒模型下设置宽度 200 再加内边距，实际占位会变吗？怎么统一两种模型？', explanation: '标准模型里声明的宽度只算内容区，加内边距和边框后占位变大。用边框盒模型可以让宽度包含内边距与边框，通常在全局统一设置。' },
      { id: 'css-margin-collapse', prompt: '上下相邻的两个块，为什么它们的间距不是两者外边距之和？', explanation: '垂直相邻的外边距会合并，取较大的那个。要避免就制造隔离：给父级加内边距或边框，或者建立独立的块级格式化上下文。' },
      { id: 'css-bfc', prompt: '块级格式化上下文能解决哪几类问题？', explanation: '它能隔离内部布局与外部：阻止外边距穿透和合并、包住浮动子元素撑开高度、避免文字环绕浮动元素。常用触发方式是改变溢出或使用专门的布局取值。' },
      { id: 'css-flex1', prompt: '写 flex: 1 的时候，浏览器实际展开成什么？', explanation: '等价于放大比例为 1、收缩比例为 1、基准尺寸为 0。基准为 0 意味着空间完全按比例分配，而不是先按内容宽度再分剩余空间。' },
      { id: 'css-absolute', prompt: '绝对定位元素的参照物是怎么确定的？', explanation: '向上找最近一个有定位的祖先作为包含块；如果整条链都没有，就参照初始包含块。所以子元素跑到意料之外的位置，多半是中间某一层加了定位。' },
      { id: 'css-center', prompt: '水平垂直居中，你会怎么选方案？', explanation: '父级用弹性或网格布局最通用，不关心子元素尺寸；绝对定位配合位移适合脱离文档流的浮层；行内内容可以用行高配合文本对齐。' },
      { id: 'css-1px', prompt: '移动端写 1 像素边框，为什么在高分屏上看起来偏粗？', explanation: '一个 CSS 像素会映射到多个物理像素，设备像素比越高越明显。常见做法是用缩放把视觉厚度压到一物理像素，或直接画细线。' },
      { id: 'css-zindex', prompt: 'z-index 设得很大，元素还是被盖住，问题在哪？', explanation: '层叠顺序只在同一层叠上下文内比较。如果祖先创建了新的上下文，子元素的层级就被限制在里面，怎么加大数值都跳不出去。' }
    ]
  },
  {
    id: 'websec',
    role: 'frontend',
    title: '跨域与前端安全',
    tags: ['CORS', 'XSS', 'CSRF'],
    sourceName: 'MDN · 跨源资源共享',
    source: 'https://developer.mozilla.org/zh-CN/docs/Web/HTTP/CORS',
    questions: [
      { id: 'sec-cors-who', prompt: '跨域是浏览器拦住了请求，还是服务端根本收不到？', explanation: '同源策略限制的是脚本读取响应，简单请求实际上已经发出并被服务端处理。所以不能靠前端跨域限制来防止越权写操作。' },
      { id: 'sec-preflight', prompt: '什么情况下浏览器要先发一次预检请求？', explanation: '当请求方法、头部或内容类型超出简单请求的范围时，会先发探测请求询问服务端是否允许，拿到许可才发真实请求。' },
      { id: 'sec-maxage', prompt: '每次请求都多一次预检往返，怎么减少？', explanation: '在预检响应里声明缓存时长，浏览器在该时间窗口内复用预检结果，不再重复探测。' },
      { id: 'sec-credential', prompt: '跨域请求要携带 Cookie，配置上有什么讲究？', explanation: '服务端不能用通配符表示来源，必须回显具体源并声明允许凭证；前端请求也要主动开启凭证。两边任一处缺失，Cookie 都不会带过去。' },
      { id: 'sec-xss', prompt: '存储型和反射型跨站脚本，差别在恶意内容存在哪里？', explanation: '存储型把脚本存进数据库，谁访问谁中招；反射型通过链接参数即时回显。防护上都要做输出转义、限制内联脚本、避免直接插入不可信内容。' },
      { id: 'sec-csrf', prompt: '跨站请求伪造是怎么利用用户身份的？', explanation: '用户登录后浏览器会带上凭证，攻击者构造一个指向目标站点的请求，浏览器自动附上 Cookie 就完成了未授权操作。防护靠限制跨站携带 Cookie、校验一次性令牌和来源。' },
      { id: 'sec-jsonp', prompt: 'JSONP 为什么能绕过同源限制，现在还有必要用吗？', explanation: '脚本标签的加载不受同源策略约束，服务端返回一段调用函数即可。但它只支持获取、没有错误处理、等于允许任意脚本执行，现在应改用标准的跨域方案。' },
      { id: 'sec-frontend-check', prompt: '前端已经做了表单校验，后端还要不要校验？', explanation: '必须校验。前端代码可以被绕过，攻击者直接调接口就能提交非法数据，所以后端要再做一次，前端校验只是为了体验和减少无效请求。' }
    ]
  },
  {
    id: 'febuild',
    role: 'frontend',
    title: '前端工程化与构建',
    tags: ['打包', '缓存', '按需加载'],
    sourceName: 'Vite · 构建生产版本',
    source: 'https://cn.vitejs.dev/guide/build.html',
    questions: [
      { id: 'fe-hash', prompt: '打包出来的文件名为什么要带一串哈希？', explanation: '内容不变则哈希不变，配合长期强缓存可以直接命中本地副本；内容一变文件名就变，浏览器自然会重新下载，不需要手动清缓存。' },
      { id: 'fe-vendor', prompt: '把第三方依赖单独拆成一个包，收益在哪？', explanation: '业务代码迭代频繁、依赖版本相对稳定。拆开后改业务不会改变依赖包的哈希，用户只需重新下载变化的小部分。' },
      { id: 'fe-lazy', prompt: '路由级按需加载是怎么减小首屏体积的？', explanation: '把不同路由的代码拆成独立文件，只有真正访问时才下载执行。首屏只加载当前页面所需的部分，代价是切换时多一次请求。' },
      { id: 'fe-treeshake', prompt: '摇树优化要生效，代码需要满足什么前提？', explanation: '依赖静态的模块语法才能判断哪些导出没被用到，同时包本身要标记为无副作用。大量动态导入和副作用的库很难被安全删除。' },
      { id: 'fe-devspeed', prompt: '开发阶段的启动和热更新，为什么能比生产构建快很多？', explanation: '开发时按需编译、只处理当前改动的模块并直接替换，不做压缩和合并；生产构建要全量打包、压缩、拆分和生成哈希，工作量完全不同。' },
      { id: 'fe-sourcemap', prompt: '生产包要不要带源码映射？', explanation: '它能还原压缩后的错误位置，方便排查，但也等于泄露源码结构。常见做法是生成后只上传到监控平台，不随静态资源对外提供。' },
      { id: 'fe-env', prompt: '前端能不能通过环境变量保存数据库密码这类密钥？', explanation: '不能。构建时注入的变量会被原样写进产物，浏览器里能直接看到。密钥只能留在服务端，前端拿到的应是有限权限的临时凭证。' },
      { id: 'fe-bundle-size', prompt: '打包体积突然变大，你从哪里查？', explanation: '先看打包分析里各模块占多少，重点排查整包引入的组件库、重复依赖的多个版本、以及被误打包的服务端代码或语言包。' }
    ]
  }
]
