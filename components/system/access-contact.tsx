import {MessageCircle} from 'lucide-react';

/** No automatic message, invented Discord link, or change to administrative approval. */
export function SammyAccessContact({registered=false}:{registered?:boolean}){
 return <aside className="notice access-discord-notice" aria-label="Contato com a Sammy no Discord">
  <strong><MessageCircle size={18} aria-hidden="true"/> Fale com a Sammy no Discord</strong>
  <p>{registered?'Para agilizar o atendimento e receber ajuda com o acesso ou os primeiros passos, fale com a Sammy no Discord e informe o e-mail usado no cadastro.':'Para agilizar a análise do pedido e a liberação do convite, fale com a Sammy no Discord e informe o e-mail usado nesta solicitação.'}</p>
 </aside>;
}
