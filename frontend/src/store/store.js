import { configureStore } from "@reduxjs/toolkit";
import auth from "./authSlice";
import toast from "./toastSlice";
import users from "./usersSlice";
import contacts from "./contactsSlice";
import companies from "./companiesSlice";
import leads from "./leadsSlice";
import deals from "./dealsSlice";
import activities from "./activitiesSlice";
import notifications from "./notificationsSlice";
import dashboard from "./dashboardSlice";

const store = configureStore({
  reducer: {
    auth,
    toast,
    users,
    contacts,
    companies,
    leads,
    deals,
    activities,
    notifications,
    dashboard,
  },
});

export default store;
