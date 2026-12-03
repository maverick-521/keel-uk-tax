import { HashRouter, Route, Routes } from 'react-router-dom'
import { Shell } from './components/Shell.tsx'
import { BooksProvider } from './state/books.tsx'
import { Dashboard } from './pages/Dashboard.tsx'
import { ExpensesPage } from './pages/ExpensesPage.tsx'
import { ExportPage } from './pages/ExportPage.tsx'
import { InvoiceEditor, InvoiceEditorRoute } from './pages/InvoiceEditor.tsx'
import { InvoicesPage } from './pages/InvoicesPage.tsx'
import { Landing } from './pages/Landing.tsx'
import { NotFound } from './pages/NotFound.tsx'
import { SettingsPage } from './pages/SettingsPage.tsx'
import { TaxPage } from './pages/TaxPage.tsx'

export default function App() {
  return (
    <BooksProvider>
      <HashRouter>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/app" element={<Shell />}>
            <Route index element={<Dashboard />} />
            <Route path="invoices" element={<InvoicesPage />} />
            <Route path="invoices/new" element={<InvoiceEditor key="new" />} />
            <Route path="invoices/:id" element={<InvoiceEditorRoute />} />
            <Route path="expenses" element={<ExpensesPage />} />
            <Route path="tax" element={<TaxPage />} />
            <Route path="export" element={<ExportPage />} />
            <Route path="settings" element={<SettingsPage />} />
          </Route>
          <Route path="*" element={<NotFound />} />
        </Routes>
      </HashRouter>
    </BooksProvider>
  )
}
