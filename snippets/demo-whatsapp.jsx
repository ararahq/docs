export const DemoWhatsApp = () => {
  const ENDPOINT = 'https://ararahq.com/api/demo-recuperacao';
  const PAGINA_DEMO = 'https://ararahq.com/demo';
  const CENARIO = 'carrinho';
  const DIGITOS_CELULAR = 11;
  const TEMPO_LIMITE_MS = 15000;
  const HTTP_CRIADO = 201;
  const HTTP_INVALIDO = 400;
  const HTTP_LIMITE = 429;

  const [nome, setNome] = useState('');
  const [telefone, setTelefone] = useState('');
  const [aceite, setAceite] = useState(false);
  const [envio, setEnvio] = useState({ estado: 'parado', mensagem: '' });

  const soDigitos = (valor) => {
    const digitos = valor.replace(/\D/g, '');
    const semDdi = digitos.length > DIGITOS_CELULAR && digitos.startsWith('55') ? digitos.slice(2) : digitos;
    return semDdi.slice(0, DIGITOS_CELULAR);
  };

  const mascara = (digitos) => {
    if (digitos.length <= 2) return digitos.length === 0 ? '' : `(${digitos}`;
    const resto = digitos.slice(2);
    if (resto.length <= 5) return `(${digitos.slice(0, 2)}) ${resto}`;
    return `(${digitos.slice(0, 2)}) ${resto.slice(0, 5)}-${resto.slice(5)}`;
  };

  const digitos = soDigitos(telefone);
  const telefoneOk = digitos.length === DIGITOS_CELULAR && digitos[2] === '9';
  const enviando = envio.estado === 'enviando';
  const pendencia = () => {
    if (nome.trim().length < 2) return 'Informe seu nome com pelo menos duas letras.';
    if (digitos.length < DIGITOS_CELULAR) return 'Digite o DDD e os nove dígitos do celular.';
    if (!telefoneOk) return 'Depois do DDD, o celular começa com 9.';
    if (!aceite) return 'Marque a autorização para receber a demonstração.';
    return '';
  };
  const falta = pendencia();
  const pronto = !falta && !enviando;
  const limparErro = () => {
    if (envio.estado !== 'parado') setEnvio({ estado: 'parado', mensagem: '' });
  };

  const mensagemDe = (corpo) =>
    corpo && typeof corpo === 'object' && corpo.error && typeof corpo.error.message === 'string'
      ? corpo.error.message
      : '';

  const enviar = async (evento) => {
    evento.preventDefault();
    if (!pronto) return;
    setEnvio({ estado: 'enviando', mensagem: '' });
    try {
      const resposta = await fetch(ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: nome.trim(), phone: digitos, scenario: CENARIO, consent: true }),
        signal: AbortSignal.timeout(TEMPO_LIMITE_MS),
      });
      if (resposta.status === HTTP_CRIADO) {
        setEnvio({ estado: 'enviado', mensagem: '' });
        return;
      }
      const corpo = await resposta.json().catch(() => null);
      if (resposta.status === HTTP_INVALIDO) {
        setEnvio({ estado: 'invalido', mensagem: 'Confira o nome e o número com DDD.' });
        return;
      }
      if (resposta.status === HTTP_LIMITE) {
        setEnvio({ estado: 'limite', mensagem: mensagemDe(corpo) || 'Limite de demonstrações atingido. Tente mais tarde.' });
        return;
      }
      setEnvio({ estado: 'erro', mensagem: '' });
    } catch {
      setEnvio({ estado: 'erro', mensagem: '' });
    }
  };

  if (envio.estado === 'enviado') {
    return (
      <div role="status" className="not-prose arara-demo">
        <p className="text-base font-semibold text-gray-900 dark:text-gray-100">Demonstração solicitada.</p>
        <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
          Confira seu WhatsApp. A mensagem vem do número de demonstração da Arara.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={enviar} aria-label="Demonstração de WhatsApp" aria-busy={enviando} className="not-prose arara-demo">
      <div className="arara-demo__campos">
        <div>
          <label htmlFor="demo-nome">
            Seu nome
          </label>
          <input
            id="demo-nome"
            name="nome"
            type="text"
            autoComplete="given-name"
            aria-describedby="demo-ajuda"
            minLength={2}
            maxLength={60}
            value={nome}
            onChange={(evento) => { limparErro(); setNome(evento.target.value); }}
            disabled={enviando}
            required
          />
        </div>
        <div>
          <label htmlFor="demo-telefone">
            Seu WhatsApp com DDD
          </label>
          <input
            id="demo-telefone"
            name="telefone"
            type="tel"
            inputMode="numeric"
            autoComplete="tel-national"
            aria-describedby="demo-ajuda"
            aria-invalid={digitos.length === DIGITOS_CELULAR && !telefoneOk}
            placeholder="(11) 99999-9999"
            value={mascara(digitos)}
            onChange={(evento) => { limparErro(); setTelefone(evento.target.value); }}
            disabled={enviando}
            required
          />
        </div>
      </div>

      <label className="arara-demo__aceite">
        <input
          id="demo-aceite"
          name="aceite"
          type="checkbox"
          checked={aceite}
          onChange={(evento) => { limparErro(); setAceite(evento.target.checked); }}
          disabled={enviando}
          required
        />
        <span>Autorizo a Arara a enviar esta demonstração para este número.</span>
      </label>

      <button
        type="submit"
        disabled={!pronto}
        aria-describedby="demo-ajuda"
        className="arara-acao"
      >
        {enviando ? 'Enviando…' : 'Receber no meu WhatsApp'}
      </button>
      <p id="demo-ajuda" role="status" aria-atomic="true">
        {enviando ? 'Aguardando a resposta da Arara.' : falta || 'Uma demonstração por número por dia.'}
      </p>

      {envio.estado === 'invalido' || envio.estado === 'limite' ? (
        <p role="alert" className="arara-demo__erro">
          {envio.mensagem}
        </p>
      ) : null}

      {envio.estado === 'erro' ? (
        <p role="alert" className="arara-demo__erro">
          Não foi possível enviar daqui agora.{' '}
          <a href={PAGINA_DEMO} target="_blank" rel="noopener noreferrer" className="underline">
            Abra a demonstração em outra aba
          </a>
          .
        </p>
      ) : null}
    </form>
  );
};
