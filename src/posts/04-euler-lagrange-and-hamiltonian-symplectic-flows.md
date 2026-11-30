---
title: "From Action Functionals to Symplectic Phase Flows"
subtitle: "Deriving the Euler–Lagrange equations, Legendre duality, and Liouville's theorem"
author: "Contributing Author"
date: "2026-08-05"
paperNumber: "No. 01"
abstract: "Classical mechanics is formulated twice: first on the tangent bundle via extremal paths of a Lagrangian action, and second on the cotangent bundle via Hamiltonian vector fields preserving a canonical symplectic 2-form. We trace the exact variational derivation connecting these dual pictures and show how volume preservation in phase space emerges effortlessly from Cartan's magic formula."
keywords: ["Variational Calculus", "Symplectic Geometry", "Hamiltonian Mechanics", "Liouville Theorem"]
---

## 1. Stationary Action and the Euler–Lagrange Equations

Let $M$ be an $n$-dimensional smooth configuration manifold with local coordinates $q = (q^1, \dots, q^n)$, and let $L : TM \to \R$ be a smooth Lagrangian depending on position $q$ and velocity $\dot{q}$. Given fixed endpoints $q_a, q_b \in M$ and a time interval $[t_0, t_1]$, the **action functional** assigns to each smooth path $\gamma : [t_0, t_1] \to M$ with $\gamma(t_0) = q_a$, $\gamma(t_1) = q_b$ the real number

\begin{equation}
\mathcal{S}[\gamma] = \int_{t_0}^{t_1} L\bigl(q(t), \dot{q}(t)\bigr)\dd{t}.
\label{eq:action}
\end{equation}

Consider a smooth one-parameter variation $q_\varepsilon(t) = q(t) + \varepsilon \eta(t)$ where the test variation $\eta(t)$ vanishes at both endpoints: $\eta(t_0) = \eta(t_1) = 0$. Differentiating $\mathcal{S}[q_\varepsilon]$ at $\varepsilon = 0$ and integrating by parts gives:

\begin{align}
\left.\frac{\mathrm{d}}{\mathrm{d}\varepsilon}\right|_{\varepsilon=0} \mathcal{S}[q_\varepsilon] &= \int_{t_0}^{t_1} \sum_{i=1}^n \left( \pdv{L}{q^i}\eta^i + \pdv{L}{\dot{q}^i}\dot{\eta}^i \right)\dd{t} \nonumber \\
&= \left[\sum_{i=1}^n \pdv{L}{\dot{q}^i}\eta^i\right]_{t_0}^{t_1} + \int_{t_0}^{t_1} \sum_{i=1}^n \left( \pdv{L}{q^i} - \frac{\mathrm{d}}{\mathrm{d}t}\pdv{L}{\dot{q}^i} \right)\eta^i(t)\dd{t}.
\label{eq:first-var}
\end{align}

Because the boundary term vanishes and $\eta$ is arbitrary on $(t_0, t_1)$, stationarity $\delta \mathcal{S} = 0$ is equivalent to the **Euler–Lagrange system**:

$$
\frac{\mathrm{d}}{\mathrm{d}t}\left(\pdv{L}{\dot{q}^i}\right) - \pdv{L}{q^i} = 0, \qquad i = 1, \dots, n.
$$

## 2. The Legendre Transform and Hamilton's Equations

When $L$ is hyperregular—meaning the fiber derivative $\mathbb{F}L : TM \to T^*M$ is a diffeomorphism—we introduce canonical momenta $p_i = \pdv{L}{\dot{q}^i}$ and pass to the Hamiltonian via the **Legendre transform**:

$$
H(q, p) = \sum_{i=1}^n p_i \dot{q}^i(q, p) - L\bigl(q, \dot{q}(q, p)\bigr).
$$

Taking the total differential $\mathrm{d}H$ while invoking the Euler–Lagrange equations $\dot{p}_i = \pdv{L}{q^i}$ cancels the $\dot{q}^i\,\mathrm{d}p_i$ variations cleanly, yielding **Hamilton's canonical equations**:

\begin{equation}
\dot{q}^i = \pdv{H}{p_i}, \qquad \dot{p}_i = -\pdv{H}{q^i}.
\label{eq:hamilton}
\end{equation}

## 3. Symplectic Structure and Liouville's Theorem

On the cotangent bundle $T^*M$, the canonical **symplectic 2-form** is defined in Darboux coordinates by $\omega = \sum_{i=1}^n \mathrm{d}q^i \wedge \mathrm{d}p_i$. Notice that $\omega = -\mathrm{d}\theta$ is exact, where $\theta = \sum_{i=1}^n p_i\,\mathrm{d}q^i$ is the tautological Liouville 1-form, hence $\mathrm{d}\omega = 0$.

System \eqref{eq:hamilton} says precisely that the Hamiltonian vector field $X_H$ satisfies the interior product identity

$$
\iota_{X_H} \omega = \mathrm{d}H.
$$

:::proposition Preservation of Symplectic Form & Phase Volume
Let $\Phi_t : T^*M \to T^*M$ be the flow of $X_H$. Then $\Phi_t^* \omega = \omega$ for all $t \in \R$, and consequently $\Phi_t$ preserves the Liouville volume form $\Omega = \frac{1}{n!}\omega^{\wedge n}$.
:::

:::proof
By Cartan's magic formula for the Lie derivative of $\omega$ along $X_H$,
$$
\mathcal{L}_{X_H} \omega = \mathrm{d}(\iota_{X_H}\omega) + \iota_{X_H}(\mathrm{d}\omega) = \mathrm{d}(\mathrm{d}H) + \iota_{X_H}(0) = 0.
$$
Since $\frac{\mathrm{d}}{\mathrm{d}t}\Phi_t^*\omega = \Phi_t^*(\mathcal{L}_{X_H}\omega) = 0$ and $\Phi_0 = \mathrm{id}$, it follows that $\Phi_t^*\omega = \omega$. Distributing the pullback across the $n$-fold wedge product gives $\Phi_t^*(\omega^{\wedge n}) = (\Phi_t^*\omega)^{\wedge n} = \omega^{\wedge n}$.
:::

:::remark
Unlike dissipative ODEs whose attractors collapse onto lower-dimensional manifolds, symplectic flows cannot have asymptotically stable equilibria: phase-space volume is an exact invariant. Numerical integrators such as Störmer–Verlet preserve a nearby modified symplectic form, avoiding secular energy drift over millions of integration steps.
:::
