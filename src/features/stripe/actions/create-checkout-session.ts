"use server";

import {redirect} from "next/navigation";
import { toActionState } from "@/components/form/utils/to-action-state";
import { getPermissions } from "@/features/auth/permissions";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";
import { trackCheckoutSessionCreated } from "@/lib/posthog/events/stripe";
import {prisma} from "@/lib/prisma";
import { stripe } from "@/lib/stripe";
import {pricingPath, signInPath, subscriptionPath} from "@/paths";
import { getBaseUrl } from "@/utils/url";


export const createCheckoutSession = async (organizationId: string | null | undefined, priceId: string) => {
    if (!organizationId) {
        redirect(signInPath());
    };

    let sessionUrl: string;

    try {
        const { user } = await getAuthOrRedirect();

        const permissions = await getPermissions({
            userId: user.id,
            organizationId,
        });

        if (!permissions.canManageSubscription) {
            return toActionState("ERROR", "Not authorized to manage subscriptions");
        }

        const stripeCustomer = await prisma.stripeCustomer.findUnique({
            where: {
                organizationId,
            }
        });

        if (!stripeCustomer) {
            return toActionState("ERROR", "Stripe customer not found")
        };

        // Handle Stripe API errors for price retrieval
        const price = await stripe.prices.retrieve(priceId);
        
        if (!price.active) {
            return toActionState("ERROR", "Selected price is no longer available");
        }

        // Handle Stripe API errors for session creation
        const session = await stripe.checkout.sessions.create({
            billing_address_collection: "auto",
            line_items: [
                {
                    price: price.id,
                    quantity: 1,
                },
            ],
            customer: stripeCustomer.customerId,
            mode: "subscription",
            success_url: `${getBaseUrl()}${subscriptionPath(organizationId)}`,
            cancel_url: `${getBaseUrl()}${pricingPath()}`,
            metadata: {
                organizationId,
            },
            subscription_data: {
                metadata: {
                    organizationId,
                },
            },
        });

        if (!session.url) {
            return toActionState("ERROR", "Session URL could not be created")
        }

        sessionUrl = session.url;

        // Track checkout session creation in PostHog (non-blocking)
        try {
            await trackCheckoutSessionCreated(organizationId, priceId, {
                sessionId: session.id,
                customerId: stripeCustomer.customerId,
            })
        } catch (posthogError) {
            // Don't break checkout flow if PostHog fails
            if (process.env.NODE_ENV === 'development') {
                console.error('[PostHog] Failed to track checkout session:', posthogError)
            }
        }
        
    } catch (error) {
        console.error('Stripe checkout session creation failed:', error);
        
        // Handle specific Stripe errors
        if (error instanceof Error) {
            if (error.message.includes('No such price')) {
                return toActionState("ERROR", "Selected price plan not found");
            }
            if (error.message.includes('No such customer')) {
                return toActionState("ERROR", "Customer account not found");
            }
            if (error.message.includes('card_declined')) {
                return toActionState("ERROR", "Payment method declined");
            }
            if (error.message.includes('insufficient_funds')) {
                return toActionState("ERROR", "Insufficient funds");
            }
        }
        
        return toActionState("ERROR", "Unable to create checkout session. Please try again.");
    }

    // Redirect outside of try/catch to avoid catching NEXT_REDIRECT
    redirect(sessionUrl);
}