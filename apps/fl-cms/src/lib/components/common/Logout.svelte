<script lang="ts">
    import type { User } from "firebase/auth";
    import { appAdapter$ } from "../../stores/app.store";

    interface Props {
        user: User | null;
    }

    let { user }: Props = $props();

    function logout() {
        $appAdapter$.signOut();
    }
</script>


<button disabled={!user} onclick={logout}>
    <i class="bx bx-log-out"></i>
    <span>Logout {user?.displayName}</span>
</button>