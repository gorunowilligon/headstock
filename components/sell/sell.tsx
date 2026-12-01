'use client'

import { useState, type FormEvent } from 'react'
import { AlertTriangle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { CategoryFields } from '@/components/sell/category-fields'
import { GlobalSpecFields } from '@/components/sell/global-spec-fields'
import { LocationFields } from '@/components/sell/location-fields'
import { PhotoUploader, type AtualizadorFotos } from '@/components/sell/photo-uploader'
import { mensagemDeErro } from '@/lib/api'
import { categorias, type Categoria } from '@/lib/categories'
import { lerEspecificacoes } from '@/lib/especificacoes'
import type { FotoAnuncio, Instrumento, NovoAnuncio } from '@/lib/models'
import { MIN_FOTOS, mensagemFotosInsuficientes } from '@/lib/photos'
import { validarFormulario } from '@/lib/validacao'

export function Sell({ catalogoMestre, localizacaoPadrao, suspenso = false, reputacaoMedia = 0, onPublish }: { catalogoMestre: Instrumento[], localizacaoPadrao: string, suspenso?: boolean, reputacaoMedia?: number, onPublish: (anuncio: NovoAnuncio) => Promise<void> }) {
  const [enviando, setEnviando] = useState(false)
  const [enviandoFotos, setEnviandoFotos] = useState(false)
  const [erroEnvio, setErroEnvio] = useState('')
  const [price, setPrice] = useState('')
  const [preencherManual, setPreencherManual] = useState(false)
  const [categoriaSelecionada, setCategoriaSelecionada] = useState<Categoria | ''>('')
  const [fotos, setFotos] = useState<FotoAnuncio[]>([])
  const [erroFotos, setErroFotos] = useState('')
  const value = Number(price) || 0

  const atualizarFotos = (novasOuFn: AtualizadorFotos) => {
    setFotos((atuais) => {
      const novas = typeof novasOuFn === 'function' ? novasOuFn(atuais) : novasOuFn
      if (novas.length >= MIN_FOTOS) setErroFotos('')
      return novas
    })
  }

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (suspenso) return
    if (enviandoFotos) {
      setErroEnvio('Aguarde o término do envio das fotos antes de publicar.')
      return
    }
    const faltamFotos = fotos.length < MIN_FOTOS
    setErroFotos(faltamFotos ? mensagemFotosInsuficientes(fotos.length) : '')
    const problema = validarFormulario(e.currentTarget, faltamFotos ? [mensagemFotosInsuficientes(fotos.length)] : [])
    if (problema) {
      setErroEnvio(problema)
      if (faltamFotos) document.getElementById('secao-fotos')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      return
    }
    const data = new FormData(e.currentTarget)
    const campo = (nome: string) => String(data.get(nome) ?? '').trim()

    const dadosBase = {
      condicao: campo('condicao'),
      preco: value,
      localizacao: campo('localizacao'),
      descricao: campo('descricao') || undefined,
      aceitaPropostas: data.get('aceitaPropostas') === 'on',
      fotos: fotos.map((foto) => foto.idFoto),
    }
    const anuncio: NovoAnuncio = preencherManual
      ? {
          ...dadosBase,
          instrumento: {
            marca: campo('marca'),
            modelo: campo('modelo'),
            categoria: categorias.find((categoria) => categoria.value === categoriaSelecionada)?.tipo ?? 'Outros',
            tipoCaptacao: campo('tipoCaptacao'),
            numeroCordas: Number(campo('numeroCordas')) || 0,
            orientacao: campo('orientacao'),
            especificacoes: lerEspecificacoes(data, categoriaSelecionada),
          },
        }
      : { ...dadosBase, idInstrumentoCatalogo: Number(campo('catalogo')) }

    setEnviando(true)
    setErroEnvio('')
    try {
      await onPublish(anuncio)
    } catch (erro) {
      setErroEnvio(mensagemDeErro(erro))
    } finally {
      setEnviando(false)
    }
  }

  return (
    <main className="bg-gray-50">
      <div className="mx-auto w-full max-w-7xl px-5 py-8 lg:px-10">
        <div className="mb-8">
          <p className="text-sm font-semibold text-red-600">Venda para a comunidade</p>
          <h1 className="mt-1 text-3xl font-extrabold">Criar anúncio</h1>
          <p className="mt-2 text-gray-500">Conte a história do seu instrumento e encontre o próximo dono.</p>
        </div>
        {/* UC22 / RF16 / RN07: com média abaixo de 2 estrelas a criação de anúncios fica suspensa até a média voltar a 2. */}
        {suspenso && (
          <div role="alert" className="mb-6 flex gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
            <AlertTriangle className="mt-0.5 size-5 shrink-0 text-amber-600" />
            <div>
              <p className="font-bold">Sua conta está suspensa de criar anúncios</p>
              <p className="mt-1">
                Sua avaliação média como vendedor é {reputacaoMedia.toFixed(1).replace('.', ',')} estrela, abaixo do mínimo de 2.
                A suspensão é retirada automaticamente quando a média voltar a 2 estrelas ou mais, com novas avaliações das suas vendas.
                Seus anúncios já publicados continuam ativos.
              </p>
            </div>
          </div>
        )}
        <form onSubmit={handleSubmit} noValidate className="grid gap-6 lg:grid-cols-[1fr_320px]">
          <div className="flex flex-col gap-6">
            <section id="secao-fotos" className="rounded-2xl border bg-white p-6">
              <h2 className="mb-1 text-lg font-bold">1. Fotos do instrumento</h2>
              <PhotoUploader fotos={fotos} onChange={atualizarFotos} onEnviandoChange={setEnviandoFotos} erro={erroFotos} />
            </section>
            <section className="rounded-2xl border bg-white p-6">
              <h2 className="mb-5 text-lg font-bold">2. O que você está vendendo?</h2>
              <label className="mb-4 block text-sm font-semibold">
                Instrumento do catálogo mestre
                <select name="catalogo" defaultValue="" required={!preencherManual} disabled={preencherManual} className="mt-2 w-full rounded-lg border bg-white px-3 py-3 font-normal disabled:bg-gray-100 disabled:text-gray-400">
                  <option value="">Selecione um instrumento</option>
                  {catalogoMestre.map((i) => <option key={i.idInstrumento} value={i.idInstrumento}>{i.marca} {i.modelo}</option>)}
                </select>
              </label>
              {catalogoMestre.length === 0 && !preencherManual && (
                <p className="-mt-2 mb-4 text-xs text-gray-500">O catálogo não está disponível agora. Marque a opção abaixo para preencher os dados do instrumento.</p>
              )}
              <label className="flex items-center gap-3 text-sm"><input type="checkbox" checked={preencherManual} onChange={(e) => setPreencherManual(e.target.checked)} /> Modelo não consta no catálogo? Preencha as especificações manualmente</label>
              {preencherManual && (
                <div className="mt-6 flex flex-col gap-5 border-t pt-6">
                  <div>
                    <label className="block text-sm font-semibold">
                      Categoria
                      <select value={categoriaSelecionada} onChange={(e) => setCategoriaSelecionada(e.target.value as Categoria | '')} required className="mt-2 w-full rounded-lg border bg-white px-3 py-3 font-normal">
                        <option value="">Selecione a categoria</option>
                        {categorias.map((categoria) => <option key={categoria.value} value={categoria.value}>{categoria.label}</option>)}
                      </select>
                    </label>
                    <p className="mt-2 text-xs text-gray-500">Todos os campos técnicos são opcionais, mas anúncios com especificações completas vendem mais rápido.</p>
                  </div>
                  <GlobalSpecFields />
                  <CategoryFields categoria={categoriaSelecionada} />
                </div>
              )}
            </section>
            <section className="rounded-2xl border bg-white p-6">
              <h2 className="mb-5 text-lg font-bold">3. Condição e preço</h2>
              <div className="grid gap-5 sm:grid-cols-2">
                <label className="block text-sm font-semibold">
                  Condição do item
                  <select name="condicao" defaultValue="" required className="mt-2 w-full rounded-lg border bg-white px-3 py-3 font-normal">
                    <option value="">Selecione</option>
                    {['Novo', 'Seminovo', 'Usado · Excelente', 'Usado · Muito bom', 'Usado · Bom', 'Usado · Regular'].map((condicao) => <option key={condicao}>{condicao}</option>)}
                  </select>
                </label>
                <label className="block text-sm font-semibold">
                  Valor do anúncio
                  <div className="mt-2 flex items-center rounded-lg border px-3">
                    <span className="text-gray-400">R$</span>
                    <input value={price} onChange={(e) => setPrice(e.target.value)} type="number" min={0.01} max={10000000} step={0.01} required className="w-full px-2 py-3 outline-none" placeholder="0,00" />
                  </div>
                </label>
              </div>
              <LocationFields valorInicial={localizacaoPadrao} />
              <label className="mt-5 block text-sm font-semibold">
                Descrição
                <textarea name="descricao" rows={4} maxLength={5000} placeholder="Estado de conservação, regulagem, acessórios que acompanham..." className="mt-2 w-full resize-none rounded-lg border bg-white px-3 py-3 font-normal" />
              </label>
              <label className="mt-5 flex items-center justify-between border-t pt-5 text-sm font-semibold">
                Aceitar propostas de preço
                <input type="checkbox" name="aceitaPropostas" defaultChecked />
              </label>
            </section>
          </div>
          <aside className="h-fit rounded-2xl border bg-white p-6 shadow-sm lg:sticky lg:top-28">
            <h2 className="font-bold">Resumo financeiro</h2>
            <p className="mt-1 text-sm text-gray-500">Você recebe após a venda.</p>
            <div className="mt-6 flex flex-col gap-3 text-sm">
              <div className="flex justify-between">
                <span>Valor do anúncio</span>
                <strong>R$ {value.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</strong>
              </div>
              <div className="flex justify-between text-gray-500">
                <span>Taxa Headstock (7%)</span>
                <span>- R$ {(value * .07).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</span>
              </div>
              <div className="mt-2 flex justify-between border-t pt-4 text-base">
                <strong>Você receberá</strong>
                <strong className="text-xl text-red-600">R$ {(value * .93).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</strong>
              </div>
            </div>
            {erroEnvio && <p role="alert" className="mt-5 text-sm font-semibold text-red-600">{erroEnvio}</p>}
            <Button type="submit" disabled={suspenso || enviando || enviandoFotos} className="mt-7 w-full bg-red-600 hover:bg-red-700">{suspenso ? 'Publicação suspensa' : enviando ? 'Publicando...' : enviandoFotos ? 'Enviando fotos...' : 'Publicar anúncio'}</Button>
          </aside>
        </form>
      </div>
    </main>
  )
}
