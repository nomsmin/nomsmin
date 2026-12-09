"use client";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

export default function AdminPage() {
  const { data: session } = useSession();
  const router = useRouter();
  const [products, setProducts] = useState<any[]>([]);

  useEffect(() => {
    if (session && session.user?.role !== "admin") router.push("/");
    fetch("/api/products").then((r) => r.json()).then(setProducts);
  }, [session]);

  async function addProduct(form: FormData) {
    await fetch("/api/products", { method: "POST", body: JSON.stringify(Object.fromEntries(form)) });
  }

  return (
    <main>
      <h1>Admin</h1>
      <form action={addProduct}>
        <input name="name" placeholder="Name" />
        <input name="price" placeholder="Price" />
        <button>Add</button>
      </form>
      <ul>{products.map((p) => <li key={p.id}>{p.name} - ৳{p.price}</li>)}</ul>
    </main>
  );
}
