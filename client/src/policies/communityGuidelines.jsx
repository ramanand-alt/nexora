// src/data/policies/communityGuidelines.jsx
import React from 'react';
import { FiUsers } from 'react-icons/fi';
import { DocHeader, H2, H3, P, UL, OL, Strong, COMPANY, WEBSITE, EMAIL } from './shared';

export default {
  slug: 'community-guidelines',
  title: 'Community Guidelines',
  icon: FiUsers,
  short: 'The behaviour we expect from everyone to keep Nexora safe and respectful.',
  content: (
    <>
      <DocHeader
        version="1.0"
        effective="Date of publication"
        contactLabel="Community Contact"
        contactEmail={EMAIL}
      />

      <H2>1. Our Community Mission</H2>
      <P>Nexora is a digital platform designed to connect people, encourage knowledge sharing, support educational growth, and help users discover professional opportunities.</P>
      <P>Our community brings together students, learners, professionals, job seekers, employers, event organizers, and other individuals.</P>
      <P>We believe that every user should have the opportunity to learn, share knowledge, connect with others, and grow in a respectful digital environment.</P>
      <P>These Community Guidelines explain the standards expected from everyone using Nexora.</P>
      <P>By using Nexora, you agree to follow these Guidelines, our User Terms &amp; Conditions, and our Privacy Policy.</P>

      <H2>2. Respect Everyone</H2>
      <P>Every user deserves to be treated with dignity and respect, regardless of their background, education, experience, profession, or personal opinions.</P>
      <P>Users must not:</P>
      <UL>
        <li>Harass, bully, threaten, or intimidate others.</li>
        <li>Use abusive, insulting, or degrading language to target individuals.</li>
        <li>Promote discrimination or hatred against individuals or groups.</li>
        <li>Encourage violence, humiliation, or targeted harassment.</li>
        <li>Repeatedly contact someone in an unwanted or threatening manner.</li>
        <li>Encourage others to attack, shame, or harass another user.</li>
      </UL>
      <P>Healthy disagreement and respectful criticism are welcome. Personal attacks and abusive behavior are not.</P>

      <H2>3. Share Valuable and Responsible Content</H2>
      <P>Nexora encourages users to share useful, meaningful, and educational content.</P>
      <P>You are encouraged to:</P>
      <UL>
        <li>Share educational information and learning resources.</li>
        <li>Publish knowledge related to medical sciences, engineering, technology, and other fields.</li>
        <li>Share professional experiences and useful insights.</li>
        <li>Participate in meaningful discussions.</li>
        <li>Give constructive feedback.</li>
        <li>Respect different opinions and perspectives.</li>
      </UL>
      <P>When sharing information, make reasonable efforts to ensure that it is accurate and presented in the correct context.</P>
      <P>Do not deliberately publish fabricated information, misleading claims, or content intended to deceive others.</P>

      <H2>4. Prohibited Content</H2>
      <P>The following content is not permitted on Nexora:</P>

      <H3>4.1 Harmful or Abusive Content</H3>
      <UL>
        <li>Threats, harassment, bullying, and intimidation.</li>
        <li>Content encouraging physical harm or violence.</li>
        <li>Content promoting self-harm or harm to others.</li>
        <li>Content supporting criminal activities or exploitation.</li>
      </UL>

      <H3>4.2 Hate and Discrimination</H3>
      <UL>
        <li>Content promoting hatred or discrimination.</li>
        <li>Attacks against individuals based on personal characteristics.</li>
        <li>Content encouraging exclusion, humiliation, or violence against a group.</li>
      </UL>

      <H3>4.3 Sexual and Exploitative Content</H3>
      <UL>
        <li>Sexual exploitation or abuse.</li>
        <li>Child sexual abuse material or sexualization of minors.</li>
        <li>Non-consensual intimate images or recordings.</li>
        <li>Sexually explicit content involving minors.</li>
        <li>Sexual harassment or unwanted sexual solicitation.</li>
      </UL>

      <H3>4.4 Fraud and Deception</H3>
      <UL>
        <li>Scams, phishing links, and fraudulent offers.</li>
        <li>Fake identities and impersonation.</li>
        <li>False job or internship opportunities.</li>
        <li>Misleading claims intended to obtain money or personal information.</li>
        <li>Fake engagement, automated spam, or manipulative activities.</li>
      </UL>

      <H3>4.5 Privacy Violations</H3>
      <UL>
        <li>Publishing another person's private information without lawful authority.</li>
        <li>Sharing private photographs, recordings, or documents without required permission.</li>
        <li>Revealing passwords, authentication codes, or confidential information.</li>
        <li>Threatening to expose another person's private information.</li>
      </UL>

      <H3>4.6 Spam and Unwanted Promotion</H3>
      <UL>
        <li>Repeated irrelevant posts or comments.</li>
        <li>Repetitive promotional content intended to disrupt discussions.</li>
        <li>Malicious links or suspicious advertisements.</li>
        <li>Artificially manipulating followers, reactions, or engagement.</li>
      </UL>

      <H3>4.7 Illegal and Dangerous Material</H3>
      <UL>
        <li>Content promoting terrorism or violent extremism.</li>
        <li>Instructions or material intended to facilitate criminal activity.</li>
        <li>Malware, malicious software, or harmful files.</li>
        <li>Content that violates applicable laws of Nepal or other applicable laws.</li>
      </UL>

      <H2>5. Educational and Professional Content</H2>
      <P>Nexora welcomes educational and professional knowledge sharing.</P>
      <P>Users publishing educational information should:</P>
      <UL>
        <li>Share information responsibly and avoid presenting speculation as established fact.</li>
        <li>Provide reliable references where appropriate.</li>
        <li>Avoid copying another person's work without permission or proper attribution.</li>
        <li>Correct significant errors when they become aware of them.</li>
        <li>Avoid presenting themselves as qualified professionals when they are not.</li>
      </UL>

      <H3>Medical and Health-Related Content</H3>
      <P>Medical and healthcare-related educational posts must not intentionally mislead users or encourage dangerous practices.</P>
      <P>Users should not present personal opinions, unverified treatments, or AI-generated responses as confirmed medical advice.</P>
      <P>People should consult qualified healthcare professionals for individual medical decisions.</P>

      <H3>Academic Integrity</H3>
      <P>Users must respect intellectual property and academic integrity.</P>
      <P>Plagiarism, unauthorized distribution of protected materials, impersonation in academic activities, and deliberate academic deception are not permitted.</P>

      <H2>6. Jobs and Internship Standards</H2>
      <P>Nexora provides access to job and internship opportunities.</P>
      <P>Users and employers must maintain honesty and professionalism.</P>

      <H3>Employers and Opportunity Providers Must:</H3>
      <UL>
        <li>Publish genuine and accurate opportunities.</li>
        <li>Provide clear eligibility requirements and descriptions.</li>
        <li>Avoid misleading salary, benefits, or job-condition claims.</li>
        <li>Not impersonate another company or organization.</li>
        <li>Not publish fraudulent recruitment opportunities.</li>
        <li>Not request money through deceptive recruitment practices.</li>
      </UL>

      <H3>Applicants Must:</H3>
      <UL>
        <li>Provide truthful information in applications.</li>
        <li>Avoid submitting fake qualifications or documents.</li>
        <li>Respect employers and other applicants.</li>
        <li>Avoid spam applications and fraudulent activities.</li>
      </UL>

      <P>Users should independently verify employers and opportunities before sharing sensitive information or making decisions.</P>
      <P>Nexora does not guarantee employment, selection, interviews, or internship placement.</P>

      <H2>7. Events and Organizer Responsibilities</H2>
      <P>Nexora allows eligible organizers to publish and manage event information.</P>
      <P>Organizers are expected to:</P>
      <UL>
        <li>Provide accurate event descriptions and schedules.</li>
        <li>Clearly communicate eligibility and participation requirements.</li>
        <li>Avoid misleading participants.</li>
        <li>Respect participants and their personal information.</li>
        <li>Communicate important changes or cancellations responsibly.</li>
        <li>Avoid fraudulent registration or participation requests.</li>
      </UL>
      <P>Participants should:</P>
      <UL>
        <li>Follow the event's published rules.</li>
        <li>Respect organizers, speakers, judges, and other participants.</li>
        <li>Avoid disruptive or abusive behavior.</li>
        <li>Provide accurate registration information.</li>
      </UL>
      <P>Event organizers remain responsible for the events they organize unless otherwise expressly agreed with the Company.</P>

      <H2>8. Protecting Minors and Young Users</H2>
      <P>Nexora is intended for users aged 12 and above, subject to applicable law and the requirements described in the User Terms &amp; Conditions.</P>
      <P>Users under 18 must follow applicable parental or legal guardian consent and supervision requirements.</P>
      <P>Everyone must help maintain a safe environment for younger users.</P>
      <P>Strictly prohibited behavior includes:</P>
      <UL>
        <li>Grooming or attempting to exploit minors.</li>
        <li>Sexual communication or inappropriate solicitation involving minors.</li>
        <li>Asking minors for intimate photographs or private sexual information.</li>
        <li>Threatening, blackmailing, or manipulating minors.</li>
        <li>Sharing or distributing child sexual abuse material.</li>
        <li>Attempting to move interactions with minors into exploitative or unsafe situations.</li>
      </UL>
      <P>Never use Nexora to exploit, endanger, or manipulate a child.</P>
      <P>Any suspected child exploitation or abuse should be reported through the Company's official contact channel. Where legally required or appropriate, the matter may be referred to competent authorities.</P>

      <H2>9. Account Authenticity and Identity</H2>
      <P>Users should maintain authentic and trustworthy accounts.</P>
      <P>You must not:</P>
      <UL>
        <li>Pretend to be another individual.</li>
        <li>Use another person's photographs or identity to deceive users.</li>
        <li>Create fake accounts to manipulate the community.</li>
        <li>Misrepresent your educational or professional qualifications.</li>
        <li>Impersonate an employer, institution, event organizer, or public authority.</li>
      </UL>
      <P>The Company may take action against accounts involved in impersonation, identity fraud, or other deceptive activities.</P>

      <H2>10. Respect Privacy and Personal Boundaries</H2>
      <P>Respect the privacy of other community members.</P>
      <P>Before sharing someone's photograph, recording, personal details, or private communication, ensure that you have the necessary legal authority or permission.</P>
      <P>Do not pressure users to disclose sensitive personal information.</P>
      <P>Users are encouraged to use available privacy and blocking controls when they do not wish to interact with another account.</P>

      <H2>11. Responsible Use of Nexon AI</H2>
      <P>Nexon AI is available to help users search for information, explore topics, and understand questions.</P>
      <P>Users must not use Nexon AI to:</P>
      <UL>
        <li>Generate content intended to harass, threaten, or exploit others.</li>
        <li>Create deceptive or fraudulent material.</li>
        <li>Facilitate illegal activities.</li>
        <li>Generate sexual or exploitative content involving minors.</li>
        <li>Produce malicious instructions or harmful material.</li>
      </UL>
      <P>AI-generated information may be inaccurate or incomplete. Users should verify important information before sharing or relying on it.</P>

      <H2>12. Copyright and Intellectual Property</H2>
      <P>Respect the intellectual property rights of others.</P>
      <P>Users must not:</P>
      <UL>
        <li>Publish copyrighted material without authorization where permission is required.</li>
        <li>Claim another person's work as their own.</li>
        <li>Use another person's logo, brand, or identity to mislead users.</li>
        <li>Distribute unauthorized copies of protected materials.</li>
      </UL>
      <P>If you believe your intellectual property rights have been violated on Nexora, contact the Company with sufficient information to identify the material and explain your complaint.</P>

      <H2>13. Reporting Violations</H2>
      <P>If you encounter content or behavior that violates these Guidelines, you may report the concern through an available reporting feature or contact the Company directly.</P>
      <P>When submitting a report, provide:</P>
      <UL>
        <li>A description of the issue.</li>
        <li>The relevant username or account, if known.</li>
        <li>A link or identifying details of the content, where available.</li>
        <li>Supporting information that can help the Company review the concern.</li>
      </UL>
      <P><Strong>Official reporting contact:</Strong> <a href={`mailto:${EMAIL}`} className="text-[#00A3FF] hover:underline">{EMAIL}</a></P>
      <P>For child safety concerns, include the subject: <Strong>Nexora Child Safety Concern</Strong>.</P>
      <P>Do not knowingly submit false or malicious reports against other users.</P>

      <H2>14. Enforcement and Possible Actions</H2>
      <P>Riseup-Tech Software Company may review reported violations and take appropriate action depending on the seriousness, frequency, context, and impact of the behavior.</P>
      <P>Possible actions include:</P>
      <OL>
        <li>Issuing a warning.</li>
        <li>Removing or restricting violating content.</li>
        <li>Restricting access to specific features.</li>
        <li>Temporarily suspending an account.</li>
        <li>Permanently disabling an account.</li>
        <li>Preserving relevant information or referring matters to competent authorities where required or permitted by law.</li>
      </OL>
      <P>Serious violations involving child exploitation, credible threats, fraud, or other unlawful conduct may result in immediate action.</P>
      <P>Where appropriate and reasonably practicable, users may request a review of an enforcement decision.</P>

      <H2>15. Our Responsibility</H2>
      <P>Riseup-Tech Software Company aims to maintain a respectful and responsible digital community.</P>
      <P>We may review reports, enforce these Guidelines, and make reasonable changes to improve community safety.</P>
      <P>However, Nexora cannot guarantee that every harmful or inappropriate activity will be identified immediately.</P>
      <P>Users should exercise caution when interacting with others and should not assume that every account, opportunity, post, or event has been independently verified.</P>
      <P>Nothing in these Guidelines removes any responsibility or legal obligation that the Company has under applicable law.</P>

      <H2>16. Updates to These Guidelines</H2>
      <P>These Community Guidelines may be updated as Nexora develops and applicable requirements change.</P>
      <P>The latest version will be published through Nexora or the Company's official website.</P>
      <P>Users are encouraged to review these Guidelines periodically.</P>

      <H2>17. Official Contact</H2>
      <P>For questions, complaints, intellectual property concerns, or community safety issues, contact:</P>
      <UL>
        <li><Strong>Company:</Strong> {COMPANY}</li>
        <li><Strong>Platform:</Strong> Nexora</li>
        <li><Strong>Website:</Strong> <a href="https://riseuptech.com.np" className="text-[#00A3FF] hover:underline">https://riseuptech.com.np</a></li>
        <li><Strong>Email:</Strong> <a href={`mailto:${EMAIL}`} className="text-[#00A3FF] hover:underline">{EMAIL}</a></li>
        <li><Strong>Jurisdiction:</Strong> Nepal</li>
      </UL>

      <div className="mt-10 rounded-2xl border border-[#00A3FF]/20 bg-gradient-to-br from-[#00A3FF]/5 to-[#5AC8FA]/5 p-6 text-center">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#0077CC] mb-2">
          Our Community Promise
        </p>
        <p className="text-lg font-bold text-gray-900">
          Learn Together. Respect Everyone. Grow Together.
        </p>
        <p className="mt-3 text-sm text-gray-700 max-w-xl mx-auto">
          Nexora is more than a digital platform. It is a community where knowledge, opportunities,
          and meaningful connections can help people grow.
        </p>
        <p className="mt-2 text-sm text-gray-700 max-w-xl mx-auto">
          Every user contributes to the kind of community we build.
        </p>
        <p className="mt-3 text-sm font-semibold text-gray-900">
          Let's make Nexora a safe, respectful, and valuable digital community.
        </p>
        <p className="mt-3 text-xs text-gray-500">— Team Nexora · Riseup-Tech Software Company.</p>
      </div>

      <P>
        <em>Document Status: Draft – Subject to Legal Review and Operational Readiness Verification.</em>
      </P>
    </>
  ),
};