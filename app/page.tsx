import TruckForm from "./components/forms/TruckForm";

export default function Home() {
  return (
    <div className="flex min-h-screen items-start justify-center bg-gray-50 py-8">
      <main className="w-full max-w-4xl p-8">
        <h1 className="text-2xl font-bold text-gray-900 mb-6 text-center">
          Truck Driver Form
        </h1>
        <TruckForm />
      </main>
    </div>
  );
}
