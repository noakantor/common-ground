import { useEffect, type ReactNode } from 'react'
import { BrowserRouter, MemoryRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { Borrowings } from './borrower/Borrowings'
import { Catalog } from './borrower/Catalog'
import { Contribute, Sent } from './borrower/Contribute'
import { Extend } from './borrower/Extend'
import { ItemDetails } from './borrower/ItemDetails'
import { BorrowerLayout, NotFound } from './borrower/Layout'
import { Confirmed, Reservation } from './borrower/Reservation'
import { Dates, Needs } from './borrower/Search'
import { InspectionPage } from './staff/Inspection'
import { StaffLayout, StaffNotFound } from './staff/Layout'
import { NewItems, Reservations, Returns } from './staff/Lists'
import { NextSteps } from './staff/NextSteps'
import { PickupDetails } from './staff/PickupDetails'
import { Replace } from './staff/Replace'
import { ReturnDetails } from './staff/ReturnDetails'
import { ReviewItem } from './staff/ReviewItem'
import { StoreProvider } from './store'

const PLACE = 'common-ground-page'
const lastPlace = () => { try { return sessionStorage.getItem(PLACE) ?? '/' } catch { return '/' } }
function RememberPlace() {
  const { pathname, search } = useLocation()
  useEffect(() => { try { sessionStorage.setItem(PLACE, pathname + search) } catch { /* storage is turned off */ } }, [pathname, search])
  return null
}
/** The shared online copy lives at one fixed address, so there the current page is kept in memory. */
const Router = ({ children }: { children: ReactNode }) => import.meta.env.MODE === 'online'
  ? <MemoryRouter initialEntries={[lastPlace()]} useTransitions={false}><RememberPlace />{children}</MemoryRouter>
  : <BrowserRouter useTransitions={false}>{children}</BrowserRouter>

export default function App() {
  return (
    <StoreProvider>
      <Router>
        <Routes>
          <Route path="staff" element={<StaffLayout />}>
            <Route index element={<Navigate to="/staff/reservations" replace />} />
            <Route path="reservations" element={<Reservations />} />
            <Route path="reservations/:loanId" element={<PickupDetails />} />
            <Route path="reservations/:loanId/replace" element={<Replace />} />
            <Route path="returns" element={<Returns />} />
            <Route path="returns/:loanId" element={<ReturnDetails />} />
            <Route path="returns/:loanId/inspect" element={<InspectionPage />} />
            <Route path="returns/:loanId/next" element={<NextSteps />} />
            <Route path="new-items" element={<NewItems />} />
            <Route path="new-items/:number" element={<ReviewItem />} />
            <Route path="*" element={<StaffNotFound />} />
          </Route>
          <Route element={<BorrowerLayout />}>
            <Route index element={<Needs />} />
            <Route path="dates" element={<Dates />} />
            <Route path="catalog" element={<Catalog />} />
            <Route path="item/:id" element={<ItemDetails />} />
            <Route path="reservation" element={<Reservation />} />
            <Route path="confirmed/:number" element={<Confirmed />} />
            <Route path="borrowings" element={<Borrowings />} />
            <Route path="extend/:loanId" element={<Extend />} />
            <Route path="contribute" element={<Navigate to="/contribute/1" replace />} />
            <Route path="contribute/:step" element={<Contribute />} />
            <Route path="contribute/sent/:number" element={<Sent />} />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </Router>
    </StoreProvider>
  )
}
