/* Téléphone : la page du module se trouve dans « Plus », et rien ne dépasse */
ok('téléphone',innerWidth===390);
click($('#mtabs [data-act=m-more]'));await wait(80);
ok('entrée dans « Plus »',!!$('#mmore [data-page=temoin]')&&/1/.test(($('#mmore [data-page=temoin] .mm-todo')||{}).textContent));
click($('#mmore [data-page=temoin]'));await wait(80);
ok('page du module au téléphone',!!$('#tm-n')&&document.documentElement.scrollWidth<=innerWidth+1,document.documentElement.scrollWidth);
