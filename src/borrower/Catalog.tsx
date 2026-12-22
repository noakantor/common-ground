import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { credits, day, plural, range } from '../domain/dates'
import { atPlanBranch, isFreeForPlan, nextFree, searchCatalog, type Filters } from '../domain/rules'
import { BRANCHES, CONDITIONS, type Branch, type Condition, type Item } from '../domain/types'
import { useStore } from '../store'
import { Button, Checkbox, conditionLabel, Radio, Tag } from '../ui/controls'
import { EmptyState, Photo } from '../ui/feedback'
import { SearchField } from '../ui/fields'
import { Icon } from '../ui/Icon'
import { Intro } from './Layout'

export const unavailableLabel = (hasDates: boolean) => (hasDates ? 'Unavailable for selected dates' : 'Unavailable right now')

function ItemCard({ item }: { item: Item }) {
  const { state } = useStore()
  const free = isFreeForPlan(state, item.id)
  const next = free ? undefined : nextFree(state, item.id)
  return (
    <Link to={`/item/${item.id}`} className={`card item-card${free ? '' : ' taken'}`}>
      <Photo item={item} />
      <div className="item-body">
        {free && !atPlanBranch(state, item) ? <Tag>At {item.branch}</Tag> : <Tag tone={free ? 'available' : 'damaged'}>{free ? 'Available' : unavailableLabel(!!state.plan.from)}</Tag>}
        <h2 className="t-section">{item.name}</h2>
        <Tag>{conditionLabel(item.condition)}</Tag>
        {next && <p className="t-small muted" style={{ marginTop: 8 }}>Next available: {day(next)}</p>}
        <div className="item-foot">
          <span className="price"><b className="t-strong">{credits(item.cost)}</b><small className="t-caption muted">{item.hold} held until return</small></span>
          <span className="btn view">View Details<Icon name="arrow" size={14} /></span>
        </div>
      </div>
    </Link>
  )
}

/** Filters live in the address, so Back and refresh keep them. */
export function Catalog() {
  const { state, dispatch } = useStore()
  const { plan } = state
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const [showFilters, setShowFilters] = useState(false)
  const list = (key: string) => params.get(key)?.split(',').filter(Boolean)
  const set = (key: string, value: string | undefined) => {
    const next = new URLSearchParams(params)
    if (value === undefined) next.delete(key); else next.set(key, value)
    setParams(next, { replace: true })
  }
  const branches = (list('at') ?? (plan.pickup ? [plan.pickup] : [])) as Branch[]
  const conditions = (list('condition') ?? []) as Condition[]
  const flag = (key: string) => params.get(key) === '1'
  const filters: Filters = {
    category: plan.category, q: params.get('q') ?? '', now: flag('now'), dates: flag('dates'), within: flag('within'), under3: flag('under3'), lowHold: flag('low'),
    conditions, branches, sort: params.get('sort') === 'recent' ? 'recent' : 'relevant',
  }
  const items = searchCatalog(state, filters)
  const inCategory = searchCatalog(state, { category: plan.category })
  const q = filters.q!.trim()
  const flags = [flag('now'), flag('dates'), flag('within'), flag('under3'), flag('low')].filter(Boolean).length
  const other = BRANCHES.filter((b) => !branches.includes(b) && searchCatalog(state, { category: plan.category, branches: [b] }).length)
  const where = plan.category ?? 'All equipment'
  const count = !inCategory.length ? 'Nothing available yet.'
    : q ? `${plural(items.length, 'item')} ${items.length === 1 ? 'matches' : 'match'} “${q}”`
      : `${plural(items.length, 'item')} ${items.length === 1 ? 'matches' : 'match'} your plans.`
  /** Items are collected at their own branch, so looking there also moves the pickup. */
  const lookAt = (b: Branch) => {
    if (!plan.pickup) return set('at', b)
    dispatch({ type: 'setPlan', plan: { pickup: b, ...((!plan.dropoff || plan.dropoff === plan.pickup) && { dropoff: b }) } })
    set('at', undefined)
  }
  const toggle = <T extends string>(key: string, all: T[], v: T, on: boolean) => set(key, (on ? [...all, v] : all.filter((x) => x !== v)).join(','))
  const check = (key: string, label: string) => <Checkbox className="choice-small" checked={flag(key)} onChange={(on) => set(key, on ? '1' : undefined)}>{label}</Checkbox>
  const summary = [where, plan.from && plan.to && range(plan.from, plan.to), plan.pickup].filter(Boolean).join(' · ')

  return (
    <>
      <div className="catalog-head">
        <Intro label="Equipment catalog" title="Equipment available for your plans" text={count} />
        <div className="summary t-small-strong"><Icon name="calendar" size={16} /><span>{summary}</span><i className="bar" />
          <Link className="link t-caption-strong" to={plan.category ? '/dates' : '/dates?back=/catalog'}>Edit</Link></div>
        <SearchField label={plan.category ? `Search in ${plan.category}` : 'Search all equipment'} value={filters.q!} onChange={(v) => set('q', v || undefined)} />
      </div>
      <div className="catalog">
        <Button look="secondary" className="narrow filter-button" aria-expanded={showFilters} onClick={() => setShowFilters(!showFilters)}><Icon name="filter" size={18} />{showFilters ? 'Hide filters' : 'Filters'}</Button>
        <aside className={`card filters${showFilters ? ' shown' : ''}`} aria-label="Filters">
          <h2 className="row t-section"><Icon name="filter" size={19} />Filters</h2>
          <fieldset><legend className="t-strong">Availability</legend>{check('now', 'Available now')}{check('dates', 'Available on selected dates')}</fieldset>
          <fieldset><legend className="t-strong">Cost</legend>{check('within', 'Within my credits')}{check('under3', 'Under 3 credits')}{check('low', 'Low credit hold')}</fieldset>
          <fieldset><legend className="t-strong">Condition</legend>
            {CONDITIONS.map((c) => <Checkbox key={c} className="choice-small" checked={conditions.includes(c)} onChange={(on) => toggle('condition', conditions, c, on)}>{c}</Checkbox>)}</fieldset>
          <fieldset><legend className="t-strong">Location</legend>
            {BRANCHES.map((b) => <Checkbox key={b} className="choice-small" checked={branches.includes(b)} onChange={(on) => toggle('at', branches, b, on)}>{b}</Checkbox>)}</fieldset>
          <fieldset><legend className="t-strong">Sort by</legend>
            <Radio name="sort" className="choice-small" checked={filters.sort === 'relevant'} onChange={() => set('sort', undefined)}>Most relevant</Radio>
            <Radio name="sort" className="choice-small" checked={filters.sort === 'recent'} onChange={() => set('sort', 'recent')}>Recently added</Radio></fieldset>
        </aside>
        <div className="grow">
          {items.length ? <div className="items">{items.map((i) => <ItemCard key={i.id} item={i} />)}</div>
            : !inCategory.length ? (
              <EmptyState icon="search" title={`No ${where} items yet`} text="Try another category, or check back soon."><Button look="secondary" onClick={() => navigate('/')}>Choose another category</Button></EmptyState>
            ) : q ? (
              <EmptyState icon="search" title={`No items match “${q}”`} text="Check the spelling or try a more general word."><Button look="secondary" onClick={() => set('q', undefined)}>Clear search</Button></EmptyState>
            ) : flags || conditions.length ? (
              <EmptyState icon="search" title="No items match these filters" text="Try removing a filter or two."><Button look="secondary" onClick={() => setParams({}, { replace: true })}>Clear filters</Button></EmptyState>
            ) : (
              <EmptyState icon="search" title={`Nothing at ${branches.join(' or ')} yet`} text={`${other.join(' and ')} ${other.length === 1 ? 'has' : 'have'} items in this category.`}>
                {other.map((b) => <Button key={b} look="secondary" onClick={() => lookAt(b)}>See items at {b}</Button>)}</EmptyState>
            )}
        </div>
      </div>
    </>
  )
}
