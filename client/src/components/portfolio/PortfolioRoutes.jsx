import { Route, Routes } from 'react-router-dom';
import PortfolioShell from './PortfolioShell';
import PortfolioHome from '../../pages/portfolio/PortfolioHome';
import PortfolioAbout from '../../pages/portfolio/PortfolioAbout';
import PortfolioProjects from '../../pages/portfolio/PortfolioProjects';
import PortfolioBlog from '../../pages/portfolio/PortfolioBlog';
import PortfolioBlogPost from '../../pages/portfolio/PortfolioBlogPost';
import PortfolioContact from '../../pages/portfolio/PortfolioContact';

export default function PortfolioRoutes({ slug, basePath = '' }) {
  return (
    <Routes>
      <Route element={<PortfolioShell slug={slug} basePath={basePath} />}>
        <Route index element={<PortfolioHome slug={slug} basePath={basePath} />} />
        <Route path="about" element={<PortfolioAbout slug={slug} />} />
        <Route path="projects" element={<PortfolioProjects slug={slug} />} />
        <Route path="blog" element={<PortfolioBlog slug={slug} basePath={basePath} />} />
        <Route
          path="blog/:postSlug"
          element={<PortfolioBlogPost slug={slug} basePath={basePath} />}
        />
        <Route path="contact" element={<PortfolioContact slug={slug} />} />
      </Route>
    </Routes>
  );
}
