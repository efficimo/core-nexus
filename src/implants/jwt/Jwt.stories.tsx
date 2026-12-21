import type { Meta, StoryObj } from "@storybook/react-vite";
import JwtTool from "./index";

// Header {"alg":"HS256","typ":"JWT"}, payload with iat and exp in 2023: expired.
const SAMPLE =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJkdWNrIiwibmFtZSI6IkxpZ25lIFrDqXJvIiwiaWF0IjoxNzAwMDAwMDAwLCJleHAiOjE3MDAwMDM2MDB9.c2lnbmF0dXJl";

const meta = {
  title: "Core Nexus/Implants/JWT Decoder",
  component: JwtTool,
  parameters: {
    layout: "fullscreen",
    docs: {
      description: {
        component:
          "Decodes a JWT without verifying its signature, and says so. Everything runs in the browser.",
      },
    },
  },
} satisfies Meta<typeof JwtTool>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Empty: Story = {};

export const ExpiredToken: Story = { args: { initial: SAMPLE } };

export const Malformed: Story = { args: { initial: "not.a-token" } };
