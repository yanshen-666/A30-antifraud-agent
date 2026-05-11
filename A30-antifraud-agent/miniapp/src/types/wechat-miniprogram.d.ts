declare namespace WechatMiniprogram {
  interface BaseDataset {
    [key: string]: unknown
  }

  interface CurrentTarget<TDataset extends BaseDataset = BaseDataset> {
    dataset: TDataset
  }

  interface CustomEvent<
    TDetail = Record<string, unknown>,
    TDataset extends BaseDataset = BaseDataset
  > {
    detail: TDetail
    currentTarget: CurrentTarget<TDataset>
  }

  interface ShareAppMessageOption {
    title: string
    path: string
  }

  type PageQuery = Record<string, string | undefined>
}

type MiniappSetData<TData extends Record<string, unknown>> = (data: Partial<TData>) => void

type MiniappPageInstance<TData extends Record<string, unknown>, TMethods extends Record<string, unknown>> = {
  data: TData
  setData: MiniappSetData<TData>
} & TMethods

type MiniappPageOptions<
  TData extends Record<string, unknown>,
  TMethods extends Record<string, unknown> = Record<string, unknown>
> = {
  data: TData
} & TMethods & ThisType<MiniappPageInstance<TData, TMethods>>

declare function App(options: Record<string, unknown>): void

declare function Page<
  TData extends Record<string, unknown>,
  TMethods extends Record<string, unknown> = Record<string, unknown>
>(options: MiniappPageOptions<TData, TMethods>): void
