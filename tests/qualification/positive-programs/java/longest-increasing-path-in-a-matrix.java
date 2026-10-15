import java.util.*;
public class Solution {
    @SuppressWarnings("unchecked") static Map<String,Object> obj(Object x) { return (Map<String,Object>)x; }
    @SuppressWarnings("unchecked") static List<Object> list(Object x) { return (List<Object>)x; }
    static long num(Object x) { return ((Number)x).longValue(); }
    static String str(Object x) { return (String)x; }
    static long[] arr(Object x) { List<Object> a=list(x); long[] r=new long[a.size()]; for(int i=0;i<r.length;i++)r[i]=num(a.get(i)); return r; }
    static List<Object> boxed(long[] a) { List<Object> r=new ArrayList<>(); for(long x:a)r.add(x);return r; }
static long[][] grid(Object raw){List<Object> rows=list(raw);long[][] a=new long[rows.size()][];for(int i=0;i<a.length;i++){Object r=rows.get(i);if(r instanceof String){a[i]=new long[str(r).length()];for(int j=0;j<a[i].length;j++)a[i][j]=str(r).charAt(j)-'0';}else a[i]=arr(r);}return a;}
static List<Object> matrix(long[][] a){List<Object> out=new ArrayList<>();for(long[] r:a)out.add(boxed(r));return out;}
static List<Integer> near(int at,int R,int C,boolean eight){List<Integer> out=new ArrayList<>();int r=at/C,c=at%C;for(int dr=-1;dr<=1;dr++)for(int dc=-1;dc<=1;dc++){if(dr==0&&dc==0||!eight&&Math.abs(dr)+Math.abs(dc)!=1)continue;int nr=r+dr,nc=c+dc;if(nr>=0&&nc>=0&&nr<R&&nc<C)out.add(nr*C+nc);}return out;}
static List<List<Integer>> components(long[][] a){List<List<Integer>> out=new ArrayList<>();int R=a.length,C=R==0?0:a[0].length;boolean[] seen=new boolean[R*C];for(int at=0;at<R*C;at++)if(a[at/C][at%C]==1&&!seen[at]){List<Integer> q=new ArrayList<>();q.add(at);seen[at]=true;for(int i=0;i<q.size();i++)for(int v:near(q.get(i),R,C,false))if(!seen[v]&&a[v/C][v%C]==1){seen[v]=true;q.add(v);}out.add(q);}return out;}

    public static Object solve(Object data) {
        Map<String,Object> d=obj(data);
long[][] a=grid(d.get("matrix"));int R=a.length,C=R==0?0:a[0].length;Integer[] order=new Integer[R*C];for(int i=0;i<order.length;i++)order[i]=i;Arrays.sort(order,(u,v)->Long.compare(a[v/C][v%C],a[u/C][u%C]));int[] dp=new int[R*C];int best=0;for(int u:order){dp[u]=1;for(int v:near(u,R,C,false))if(a[v/C][v%C]>a[u/C][u%C])dp[u]=Math.max(dp[u],dp[v]+1);best=Math.max(best,dp[u]);}return best;
    }
}
