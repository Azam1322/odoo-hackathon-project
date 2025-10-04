
import { initializeApp } from "firebase/app";
import { getFirestore, writeBatch, collection, getDocs } from "firebase/firestore";
import { firebaseConfig } from "./firebase/config";

const app = initializeApp(firebaseConfig);
const firestore = getFirestore(app);

async function clearDatabase() {
    if (!firestore) {
        throw new Error("Firestore instance is not available");
    }
    const batch = writeBatch(firestore);
    try {
        const expensesSnapshot = await getDocs(collection(firestore, "expenses"));
        expensesSnapshot.forEach(doc => {
            batch.delete(doc.ref);
        });
        const usersSnapshot = await getDocs(collection(firestore, "users"));
        usersSnapshot.forEach(doc => {
            batch.delete(doc.ref);
        });
        const companiesSnapshot = await getDocs(collection(firestore, "companies"));
        companiesSnapshot.forEach(doc => {
            batch.delete(doc.ref);
        });
        await batch.commit();
        console.log("Database cleared successfully.");
    } catch (e) {
        console.error("Could not clear database.", e);
    }
}

clearDatabase();
