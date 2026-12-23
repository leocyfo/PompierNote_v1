click(navBtn('temoin'));await wait(60);
ok('la page s’ouvre',/1 témoin/.test($('#tm-n').textContent));
