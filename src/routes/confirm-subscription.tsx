import {createFileRoute} from "@tanstack/react-router";
import ConfirmSubscription from "@/pages/ConfirmSubscription";
export const Route=createFileRoute("/confirm-subscription")({
 head:()=>({meta:[{title:"Confirm subscription — Lake Geneva Brief"},{name:"robots",content:"noindex,nofollow"},{name:"referrer",content:"no-referrer"}]}),
 component:ConfirmSubscription,
});
