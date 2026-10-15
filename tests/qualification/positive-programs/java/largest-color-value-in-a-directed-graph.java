import java.util.*;
public class Solution {
    @SuppressWarnings("unchecked") static Map<String,Object> obj(Object x) { return (Map<String,Object>)x; }
    @SuppressWarnings("unchecked") static List<Object> list(Object x) { return (List<Object>)x; }
    static long num(Object x) { return ((Number)x).longValue(); }
    static String str(Object x) { return (String)x; }
    static long[] arr(Object x) { List<Object> a=list(x); long[] r=new long[a.size()]; for(int i=0;i<r.length;i++)r[i]=num(a.get(i)); return r; }
    static List<Object> boxed(long[] a) { List<Object> r=new ArrayList<>(); for(long x:a)r.add(x);return r; }
static List<List<Integer>> adj(int n,Object raw,boolean directed){List<List<Integer>> a=new ArrayList<>();for(int i=0;i<n;i++)a.add(new ArrayList<>());for(Object x:list(raw)){long[] e=arr(x);a.get((int)e[0]).add((int)e[1]);if(!directed)a.get((int)e[1]).add((int)e[0]);}return a;}
    public static Object solve(Object data) {
        Map<String,Object> d=obj(data);
String colors=str(d.get("colors"));int n=colors.length();List<List<Integer>> a=adj(n,d.get("edges"),true);int[] deg=new int[n];for(List<Integer> vs:a)for(int v:vs)deg[v]++;List<Integer> q=new ArrayList<>();for(int i=0;i<n;i++)if(deg[i]==0)q.add(i);int[][] dp=new int[n][26];int best=0;for(int i=0;i<q.size();i++){int u=q.get(i);dp[u][colors.charAt(u)-'a']++;for(int x:dp[u])best=Math.max(best,x);for(int v:a.get(u)){for(int c=0;c<26;c++)dp[v][c]=Math.max(dp[v][c],dp[u][c]);if(--deg[v]==0)q.add(v);}}return q.size()==n?best:-1;
    }
}
