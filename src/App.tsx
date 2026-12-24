import { HashRouter, Routes, Route } from "react-router-dom";
import { AuthProvider, RequireAuth } from "./context/AuthContext";
import { SiteDataProvider } from "./context/SiteDataContext";
import Header from "./components/Header";
import Footer from "./components/Footer";
import CursorFollower from "./components/CursorFollower";
import HomePage from "./pages/HomePage";
import ProductsPage from "./pages/ProductsPage";
import ProductPage from "./pages/ProductPage";
import DocumentsPage from "./pages/DocumentsPage";
import AboutPage from "./pages/AboutPage";
import EnergyEfficiencyPage from "./pages/EnergyEfficiencyPage";
import AllAboutPipesPage from "./pages/AllAboutPipesPage";
import StandardsPage from "./pages/StandardsPage";
import ProjectsPage from "./pages/ProjectsPage";
import ProjectDetailPage from "./pages/ProjectDetailPage";
import NewsPage from "./pages/NewsPage";
import NewsDetailPage from "./pages/NewsDetailPage";
import ContactsPage from "./pages/ContactsPage";
import SalesDepartmentPage from "./pages/SalesDepartmentPage";
import SupplyDepartmentPage from "./pages/SupplyDepartmentPage";
import DealersPage from "./pages/DealersPage";
import AccountingPage from "./pages/AccountingPage";
import ClientDocumentsPage from "./pages/ClientDocumentsPage";
import ClientDocumentDetailPage from "./pages/ClientDocumentDetailPage";
import RequestPage from "./pages/RequestPage";
import ScrollToTop from "./components/ScrollToTop";
import AdminLoginPage from "./pages/admin/AdminLoginPage";
import AdminLayout from "./components/admin/AdminLayout";
import AdminHomePageEditorPage from "./pages/admin/AdminHomePageEditorPage";
import AdminAboutPageEditorPage from "./pages/admin/AdminAboutPageEditorPage";
import {
  AdminCatalogCategoriesPage,
  AdminCatalogProductsPage,


  AdminPlaceholderPage,
} from "./pages/admin/AdminPlaceholderPages";
import AdminEnergyEfficiencyEditorPage from "./pages/admin/AdminEnergyEfficiencyEditorPage";
import ArticleDetailPage from "./pages/ArticleDetailPage";
import AdminAllAboutPipesEditorPage from "./pages/admin/AdminAllAboutPipesEditorPage";
import AdminStandardsEditorPage from "./pages/admin/AdminStandardsEditorPage";
import AdminProjectsEditorPage from "./pages/admin/AdminProjectsEditorPage";
import AdminProjectsListPage from "./pages/admin/AdminProjectsListPage";
import AdminProjectEditorPage from "./pages/admin/AdminProjectEditorPage";
import AdminEnergyArticlesListPage from "./pages/admin/AdminEnergyArticlesListPage";
import AdminEnergyArticleEditorPage from "./pages/admin/AdminEnergyArticleEditorPage";
import EnergyArticlePage from "./pages/EnergyArticlePage";
import AdminSalesPageEditorPage from "./pages/admin/AdminSalesPageEditorPage";
import AdminSupplyPageEditorPage from "./pages/admin/AdminSupplyPageEditorPage";
import AdminNewsListPage from "./pages/admin/AdminNewsListPage";
import AdminNewsCreatePage from "./pages/admin/AdminNewsCreatePage";
import AdminNewsPageEditorPage from "./pages/admin/AdminNewsPageEditorPage";
import AdminAccountingPageEditorPage from "./pages/admin/AdminAccountingPageEditorPage";
import AdminRequestPageEditorPage from "./pages/admin/AdminRequestPageEditorPage";
import AdminDealersListPage from "./pages/admin/AdminDealersListPage";
import AdminDealerEditorPage from "./pages/admin/AdminDealerEditorPage";
import AdminDealersPageEditorPage from "./pages/admin/AdminDealersPageEditorPage";
import AdminDocumentsListPage from "./pages/admin/AdminDocumentsListPage";
import AdminDocumentEditorPage from "./pages/admin/AdminDocumentEditorPage";
export default function App() {
  return (
    <HashRouter>
      <AuthProvider>
        <SiteDataProvider>
          <ScrollToTop />
          <CursorFollower />
          <Routes>
            {/* Админ-панель — без шапки и подвала основной части сайта */}
            <Route path="/admin-login" element={<AdminLoginPage />} />
            <Route
              path="/admin"
              element={
                <RequireAuth>
                  <AdminLayout />
                </RequireAuth>
              }
            >
              <Route index element={<AdminHomePageEditorPage />} />
              <Route path="home-page" element={<AdminHomePageEditorPage />} />

              {/* Страницы сайта */}
              <Route
                path="pages/about"
                element={<AdminAboutPageEditorPage />}
              />
              <Route
                path="pages/energy"
                element={<AdminEnergyEfficiencyEditorPage />}
              />
              <Route
                path="pages/about-pipes"
                element={<AdminAllAboutPipesEditorPage />}
              />

              {/* Статьи: энергоэффективность */}
              <Route
                path="pages/energy/articles"
                element={<AdminEnergyArticlesListPage />}
              />
              <Route
                path="pages/energy/articles/create"
                element={<AdminEnergyArticleEditorPage />}
              />
              <Route
                path="pages/energy/articles/:id"
                element={<AdminEnergyArticleEditorPage />}
              />

              {/* Статьи: всё о трубах */}
              <Route
                path="pages/about-pipes/articles"
                element={<AdminEnergyArticlesListPage />}
              />
              <Route
                path="pages/about-pipes/articles/create"
                element={<AdminEnergyArticleEditorPage />}
              />
              <Route
                path="pages/about-pipes/articles/:id"
                element={<AdminEnergyArticleEditorPage />}
              />

              {/* Статьи: все вместе */}
              <Route
                path="pages/articles"
                element={<AdminEnergyArticlesListPage />}
              />

              <Route
                path="pages/articles/create"
                element={<AdminEnergyArticleEditorPage />}
              />
              <Route
                path="pages/articles/:id"
                element={<AdminEnergyArticleEditorPage />}
              />

              <Route
                path="pages/standards"
                element={<AdminStandardsEditorPage />}
              />
              <Route
                path="pages/projects"
                element={<AdminProjectsEditorPage />}
              />
              
              <Route
                path="pages/projects/items"
                element={<AdminProjectsListPage />}
              />
              <Route
                path="pages/projects/items/create"
                element={<AdminProjectEditorPage />}
              />
              <Route
                path="pages/projects/items/:id"
                element={<AdminProjectEditorPage />}
              />
    <Route path="documents/list" element={<AdminDocumentsListPage />} />
<Route path="documents/create" element={<AdminDocumentEditorPage />} />
<Route path="documents/:id" element={<AdminDocumentEditorPage />} />
              <Route
                path="pages/contacts"
                element={
                  <AdminPlaceholderPage
                    title="Контакты"
                    description="Редактирование страницы «Контакты»"
                  />
                }
              />
<Route path="pages/contacts/dealers" element={<AdminDealersListPage />} />
<Route path="pages/contacts/dealers/page" element={<AdminDealersPageEditorPage/>} />
<Route path="pages/contacts/dealers/create" element={<AdminDealerEditorPage />} />
<Route path="pages/contacts/dealers/:id" element={<AdminDealerEditorPage />} />
              <Route path="pages/request" element={<AdminRequestPageEditorPage />} />
<Route path="pages/contacts/sales" element={<AdminSalesPageEditorPage />} />
<Route path="pages/contacts/accounting" element={<AdminAccountingPageEditorPage />} />
<Route path="pages/contacts/supply" element={<AdminSupplyPageEditorPage />} />
              {/* Каталог */}
              <Route
                path="catalog/categories"
                element={<AdminCatalogCategoriesPage />}
              />
              <Route
                path="catalog/products"
                element={<AdminCatalogProductsPage />}
              />

<Route path="news/list" element={<AdminNewsListPage />} />
<Route path="news/page" element={<AdminNewsPageEditorPage />} />
<Route path="news/create" element={<AdminNewsCreatePage />} />
<Route path="news/:id" element={<AdminNewsCreatePage />} />
            </Route>

            {/* Пользовательская часть сайта */}
            <Route
              path="/*"
              element={
                <div className="min-h-screen flex flex-col">
                  <Header />
                  <main className="flex-1">
                    <Routes>
                      <Route path="/" element={<HomePage />} />
                      <Route path="/products" element={<ProductsPage />} />
                      <Route
                        path="/products/:categoryId"
                        element={<ProductsPage />}
                      />
                      <Route
                        path="/products/:categoryId/:productId"
                        element={<ProductPage />}
                      />
                      <Route path="/documents" element={<DocumentsPage />} />
                      <Route path="/about" element={<AboutPage />} />
                      <Route
                        path="/energy"
                        element={<EnergyEfficiencyPage />}
                      />
                      <Route
                        path="/energy/:slug"
                        element={<EnergyArticlePage />}
                      />
                      <Route
                        path="/about-pipes"
                        element={<AllAboutPipesPage />}
                      />
                      <Route
                        path="/about-pipes/:slug"
                        element={<ArticleDetailPage />}
                      />{" "}
                      <Route path="/standards" element={<StandardsPage />} />
                      <Route path="/projects" element={<ProjectsPage />} />
                      <Route
                        path="/projects/:projectId"
                        element={<ProjectDetailPage />}
                      />
                      <Route path="/news" element={<NewsPage />} />
                      <Route path="/news/:slug" element={<NewsDetailPage />} />
                      <Route path="/contacts" element={<ContactsPage />} />
                      <Route
                        path="/contacts/sales"
                        element={<SalesDepartmentPage />}
                      />
                      <Route
                        path="/contacts/supply"
                        element={<SupplyDepartmentPage />}
                      />
                      <Route
                        path="/contacts/dealers"
                        element={<DealersPage />}
                      />
                      <Route
                        path="/contacts/accounting"
                        element={<AccountingPage />}
                      />
                      <Route
                        path="/documents/client"
                        element={<ClientDocumentsPage />}
                      />
                      <Route
                        path="/documents/client/:slug"
                        element={<ClientDocumentDetailPage />}
                      />
                      <Route path="/request" element={<RequestPage />} />
                    </Routes>
                  </main>
                  <Footer />
                </div>
              }
            />
          </Routes>
        </SiteDataProvider>
      </AuthProvider>
    </HashRouter>
  );
}
