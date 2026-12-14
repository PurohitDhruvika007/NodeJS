import { BrowserRouter } from "react-router-dom";

import AppRoutes from "./routes/AppRoutes";
import AuthInitializer from "./components/layout/AuthInitializer";
import RestaurantBranding from "./components/layout/RestaurantBranding";

function App() {
    return (
        <BrowserRouter>
            <AuthInitializer>
                <RestaurantBranding />
                <AppRoutes />
            </AuthInitializer>
        </BrowserRouter>
    );
}

export default App;