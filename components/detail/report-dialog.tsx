'use client'

import { useState, type FormEvent } from 'react'
import { Flag } from 'lucide-react'
import { Modal } from '@/components/common/modal'
import { Button } from '@/components/ui/button'
import { mensagemDeErro } from '@/lib/api'
import type { NovaDenuncia } from '@/lib/models'
import { validarFormulario } from '@/lib/validacao'

/** RF12: o que pode ser denunciado — um anúncio, o perfil de um usuário ou uma mensagem do chat. */
export type AlvoDenuncia =
  | { tipo: 'anuncio', idAnuncio: number }
  | { tipo: 'usuario', idUsuario: number, nome: string }
  | { tipo: 'mensagem', idMensagem: number }

const textos = {
  anuncio: {
    titulo: 'Denunciar anúncio',
    motivos: ['Anúncio falso ou golpe', 'Produto proibido', 'Informações enganosas', 'Conteúdo ofensivo', 'Outro'],
    placeholder: 'Descreva o problema com este anúncio...',
  },
  usuario: {
    titulo: 'Denunciar usuário',
    motivos: ['Perfil falso', 'Tentativa de golpe', 'Comportamento abusivo', 'Negociação fora da plataforma', 'Outro'],
    placeholder: 'Descreva o problema com este usuário...',
  },
  mensagem: {
    titulo: 'Denunciar mensagem',
    motivos: ['Mensagem suspeita ou golpe', 'Assédio ou ofensa', 'Spam', 'Pedido de pagamento fora da plataforma', 'Outro'],
    placeholder: 'Descreva o problema com esta mensagem...',
  },
} as const

export function corpoDaDenuncia(alvo: AlvoDenuncia, motivo: string, descricaoTextual: string): NovaDenuncia {
  if (alvo.tipo === 'anuncio') return { idAnuncio: alvo.idAnuncio, motivo, descricaoTextual }
  if (alvo.tipo === 'usuario') return { idUsuarioDenunciado: alvo.idUsuario, motivo, descricaoTextual }
  return { idMensagem: alvo.idMensagem, motivo, descricaoTextual }
}

export function ReportDialog({ alvo, onEnviar, onClose }: { alvo: AlvoDenuncia, onEnviar: (denuncia: NovaDenuncia) => Promise<void>, onClose: () => void }) {
  const [motivo, setMotivo] = useState('')
  const [descricaoTextual, setDescricaoTextual] = useState('')
  const [erro, setErro] = useState('')
  const [enviando, setEnviando] = useState(false)
  const texto = textos[alvo.tipo]
  const titulo = alvo.tipo === 'usuario' ? `Denunciar ${alvo.nome}` : texto.titulo

  const enviar = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (enviando) return
    const problema = validarFormulario(e.currentTarget)
    if (problema) return setErro(problema)
    setErro('')
    setEnviando(true)
    try {
      await onEnviar(corpoDaDenuncia(alvo, motivo, descricaoTextual.trim()))
    } catch (falha) {
      setErro(mensagemDeErro(falha))
      setEnviando(false)
    }
  }

  return (
    <Modal titulo={titulo} icone={<Flag className="size-5" />} onClose={onClose}>
      <form onSubmit={enviar} noValidate>
        <label className="mt-5 block text-sm font-semibold">
          Motivo da denúncia
          <select value={motivo} onChange={(e) => setMotivo(e.target.value)} required autoFocus className="mt-2 w-full rounded-lg border bg-white px-3 py-3 font-normal">
            <option value="">Selecione</option>
            {texto.motivos.map((m) => <option key={m}>{m}</option>)}
          </select>
        </label>
        <label className="mt-4 block text-sm font-semibold">
          Descrição
          <textarea
            value={descricaoTextual}
            onChange={(e) => setDescricaoTextual(e.target.value)}
            required
            minLength={5}
            maxLength={2000}
            rows={4}
            className="mt-2 w-full resize-none rounded-lg border px-3 py-3 font-normal outline-none focus:border-red-600"
            placeholder={texto.placeholder}
          />
        </label>
        {erro && <p role="alert" className="mt-3 text-sm font-semibold text-red-600">{erro}</p>}
        <div className="mt-6 flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={onClose}>Cancelar</Button>
          <Button type="submit" disabled={enviando} className="bg-red-600 hover:bg-red-700">{enviando ? 'Enviando...' : 'Enviar denúncia'}</Button>
        </div>
      </form>
    </Modal>
  )
}
